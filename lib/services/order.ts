/**
 * 注文処理サービス（Bブック）
 *
 * 注文は外部に送信せず、自社内で即時約定
 */

import prisma from '@/lib/prisma'
import { OrderSide, OrderType, OrderStatus, PositionStatus } from '@prisma/client'
import { lotToBigInt, priceToBigInt, bigIntToAmount } from '@/lib/utils/bigint'
import { getExecutionPrice, getClosePrice } from '@/lib/utils/price'
import { calculateRequiredMargin, canOpenPosition, calculateAccountMetrics } from './margin'
import { calculateCommission } from './pnl'
import { broadcastPositionUpdate, broadcastBalanceUpdate } from '@/lib/pusher-server'

// 現在価格のキャッシュ（実際にはRedisやPusherから取得）
let currentPrice: { bid: bigint; ask: bigint; timestamp: number } | null = null

/**
 * 現在価格を更新
 */
export function updateCurrentPrice(bid: bigint, ask: bigint): void {
  currentPrice = { bid, ask, timestamp: Date.now() }
}

/**
 * 現在価格を取得
 */
export function getCurrentPrice(): { bid: bigint; ask: bigint } | null {
  if (!currentPrice || Date.now() - currentPrice.timestamp > 5000) {
    return null // 5秒以上古い価格は無効
  }
  return { bid: currentPrice.bid, ask: currentPrice.ask }
}

/**
 * 成行注文を実行（Bブック）
 */
export async function executeMarketOrder(params: {
  accountId: string
  side: OrderSide
  lots: number
  stopLoss?: number
  takeProfit?: number
}): Promise<{ orderId: string; positionId: string; filledPrice: bigint }> {
  const { accountId, side, lots, stopLoss, takeProfit } = params

  // 現在価格を取得
  const price = getCurrentPrice()
  if (!price) {
    throw new Error('価格が取得できません。しばらく待ってから再度お試しください。')
  }

  // ロット数をBigIntに変換
  const quantity = lotToBigInt(lots)

  // 約定価格を決定（BUYはAsk、SELLはBid）
  const filledPrice = getExecutionPrice(side, price.bid, price.ask)

  // 口座情報を取得
  const account = await prisma.account.findUnique({
    where: { id: accountId },
    include: {
      positions: {
        where: { status: PositionStatus.OPEN },
      },
    },
  })

  if (!account) {
    throw new Error('口座が見つかりません')
  }

  // 必要証拠金を計算
  const requiredMargin = calculateRequiredMargin(quantity, filledPrice, account.leverage)

  // 現在の口座状況を計算
  const accountMetrics = calculateAccountMetrics(
    account.balance,
    account.positions.map((p) => ({
      side: p.side,
      quantity: p.quantity,
      entryPrice: p.entryPrice,
      margin: p.margin,
    })),
    price.bid,
    price.ask
  )

  // 証拠金チェック
  if (!canOpenPosition(requiredMargin, accountMetrics.freeMargin)) {
    throw new Error('証拠金が不足しています')
  }

  // 手数料を計算
  const systemSettings = await prisma.systemSettings.findFirst()
  const commissionPerLot = systemSettings?.commissionPerLot || 0n
  const commission = calculateCommission(quantity, commissionPerLot)

  // トランザクションで注文・ポジション・取引を作成
  const result = await prisma.$transaction(async (tx) => {
    // 注文を作成（即時約定）
    const order = await tx.order.create({
      data: {
        accountId,
        symbol: 'GBPJPY',
        side,
        orderType: OrderType.MARKET,
        quantity,
        status: OrderStatus.FILLED,
        filledQuantity: quantity,
        filledPrice,
        stopLoss: stopLoss ? priceToBigInt(stopLoss) : null,
        takeProfit: takeProfit ? priceToBigInt(takeProfit) : null,
        filledAt: new Date(),
      },
    })

    // ポジションを作成
    const position = await tx.position.create({
      data: {
        accountId,
        symbol: 'GBPJPY',
        side,
        quantity,
        entryPrice: filledPrice,
        stopLoss: stopLoss ? priceToBigInt(stopLoss) : null,
        takeProfit: takeProfit ? priceToBigInt(takeProfit) : null,
        margin: requiredMargin,
        status: PositionStatus.OPEN,
      },
    })

    // 取引履歴を作成
    await tx.trade.create({
      data: {
        accountId,
        orderId: order.id,
        positionId: position.id,
        symbol: 'GBPJPY',
        side,
        tradeType: 'OPEN',
        quantity,
        price: filledPrice,
        commission,
      },
    })

    // 注文とポジションをリンク
    await tx.order.update({
      where: { id: order.id },
      data: { positionId: position.id },
    })

    // 口座の証拠金を更新
    const newUsedMargin = account.usedMargin + requiredMargin
    const newBalance = account.balance - commission // 手数料を引く
    const newEquity = newBalance + accountMetrics.unrealizedPnl
    const newFreeMargin = newEquity - newUsedMargin

    await tx.account.update({
      where: { id: accountId },
      data: {
        balance: newBalance,
        equity: newEquity,
        usedMargin: newUsedMargin,
        freeMargin: newFreeMargin,
      },
    })

    // 監査ログ
    await tx.auditLog.create({
      data: {
        userId: account.userId,
        action: 'ORDER_EXECUTED',
        entityType: 'Order',
        entityId: order.id,
        newValue: {
          side,
          quantity: quantity.toString(),
          filledPrice: filledPrice.toString(),
          commission: commission.toString(),
        },
      },
    })

    return { order, position }
  })

  // リアルタイム通知
  await broadcastPositionUpdate(account.userId, 'opened', {
    positionId: result.position.id,
    symbol: 'GBPJPY',
    side,
    quantity,
    entryPrice: filledPrice,
  })

  return {
    orderId: result.order.id,
    positionId: result.position.id,
    filledPrice,
  }
}

/**
 * ポジションを決済
 */
export async function closePosition(params: {
  positionId: string
  accountId: string
  quantity?: bigint // 部分決済用（未指定で全決済）
}): Promise<{ pnl: bigint }> {
  const { positionId, accountId, quantity: closeQuantity } = params

  // 現在価格を取得
  const price = getCurrentPrice()
  if (!price) {
    throw new Error('価格が取得できません')
  }

  // ポジションを取得
  const position = await prisma.position.findUnique({
    where: { id: positionId },
    include: { account: true },
  })

  if (!position) {
    throw new Error('ポジションが見つかりません')
  }

  if (position.accountId !== accountId) {
    throw new Error('アクセス権がありません')
  }

  if (position.status !== PositionStatus.OPEN) {
    throw new Error('このポジションは既に決済されています')
  }

  // 決済数量
  const quantityToClose = closeQuantity || position.quantity

  if (quantityToClose > position.quantity) {
    throw new Error('決済数量が保有数量を超えています')
  }

  // 決済価格を決定（BUYポジションはBidで決済、SELLポジションはAskで決済）
  const closePrice = getClosePrice(position.side, price.bid, price.ask)

  // 損益を計算
  const priceDiff = position.side === OrderSide.BUY
    ? closePrice - position.entryPrice
    : position.entryPrice - closePrice
  const pnl = (priceDiff * quantityToClose * 10000n) / (10000n * 1000n)

  // 手数料を計算
  const systemSettings = await prisma.systemSettings.findFirst()
  const commissionPerLot = systemSettings?.commissionPerLot || 0n
  const commission = calculateCommission(quantityToClose, commissionPerLot)

  // 実現損益（手数料差引後）
  const realizedPnl = pnl - commission

  // 部分決済かどうか
  const isPartialClose = quantityToClose < position.quantity

  await prisma.$transaction(async (tx) => {
    // 決済注文を作成
    const closeOrder = await tx.order.create({
      data: {
        accountId,
        symbol: 'GBPJPY',
        side: position.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
        orderType: OrderType.MARKET,
        quantity: quantityToClose,
        status: OrderStatus.FILLED,
        filledQuantity: quantityToClose,
        filledPrice: closePrice,
        positionId,
        filledAt: new Date(),
      },
    })

    // 取引履歴を作成
    await tx.trade.create({
      data: {
        accountId,
        orderId: closeOrder.id,
        positionId,
        symbol: 'GBPJPY',
        side: position.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
        tradeType: 'CLOSE',
        quantity: quantityToClose,
        price: closePrice,
        commission,
        pnl,
      },
    })

    // ポジションを更新
    if (isPartialClose) {
      // 部分決済：数量と証拠金を減らす
      const remainingQuantity = position.quantity - quantityToClose
      const remainingMargin = (position.margin * remainingQuantity) / position.quantity

      await tx.position.update({
        where: { id: positionId },
        data: {
          quantity: remainingQuantity,
          margin: remainingMargin,
        },
      })
    } else {
      // 全決済：ポジションをクローズ
      await tx.position.update({
        where: { id: positionId },
        data: {
          status: PositionStatus.CLOSED,
          closePrice,
          realizedPnl,
          closedAt: new Date(),
        },
      })
    }

    // 口座を更新
    const account = position.account
    const releasedMargin = isPartialClose
      ? (position.margin * quantityToClose) / position.quantity
      : position.margin

    const newBalance = account.balance + realizedPnl
    const newUsedMargin = account.usedMargin - releasedMargin

    // 再計算が必要（他のポジションの未実現損益も含める）
    const openPositions = await tx.position.findMany({
      where: {
        accountId,
        status: PositionStatus.OPEN,
        id: { not: isPartialClose ? undefined : positionId },
      },
    })

    const metrics = calculateAccountMetrics(
      newBalance,
      openPositions.map((p) => ({
        side: p.side,
        quantity: p.quantity,
        entryPrice: p.entryPrice,
        margin: p.margin,
      })),
      price.bid,
      price.ask
    )

    await tx.account.update({
      where: { id: accountId },
      data: {
        balance: newBalance,
        equity: metrics.equity,
        usedMargin: metrics.usedMargin,
        freeMargin: metrics.freeMargin,
      },
    })

    // 監査ログ
    await tx.auditLog.create({
      data: {
        userId: account.userId,
        action: 'POSITION_CLOSED',
        entityType: 'Position',
        entityId: positionId,
        newValue: {
          closePrice: closePrice.toString(),
          realizedPnl: realizedPnl.toString(),
          partial: isPartialClose,
        },
      },
    })
  })

  // リアルタイム通知
  await broadcastPositionUpdate(position.account.userId, 'closed', {
    positionId,
    symbol: 'GBPJPY',
    side: position.side,
    quantity: quantityToClose,
    closePrice,
    pnl: realizedPnl,
  })

  return { pnl: realizedPnl }
}

/**
 * ストップロス/テイクプロフィットを更新
 */
export async function updateStopLossTakeProfit(params: {
  positionId: string
  accountId: string
  stopLoss?: number | null
  takeProfit?: number | null
}): Promise<void> {
  const { positionId, accountId, stopLoss, takeProfit } = params

  const position = await prisma.position.findUnique({
    where: { id: positionId },
  })

  if (!position || position.accountId !== accountId) {
    throw new Error('ポジションが見つかりません')
  }

  if (position.status !== PositionStatus.OPEN) {
    throw new Error('このポジションは既に決済されています')
  }

  await prisma.position.update({
    where: { id: positionId },
    data: {
      stopLoss: stopLoss !== undefined
        ? (stopLoss === null ? null : priceToBigInt(stopLoss))
        : position.stopLoss,
      takeProfit: takeProfit !== undefined
        ? (takeProfit === null ? null : priceToBigInt(takeProfit))
        : position.takeProfit,
    },
  })
}
