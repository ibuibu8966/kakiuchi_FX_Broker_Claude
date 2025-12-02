/**
 * ロスカット処理サービス
 *
 * 証拠金維持率が20%以下になった場合にポジションを強制決済
 */

import prisma from '@/lib/prisma'
import { PositionStatus, OrderSide, OrderType, OrderStatus } from '@prisma/client'
import { calculateAccountMetrics, shouldLiquidate } from './margin'
import { getCurrentPrice } from './order'
import { getClosePrice } from '@/lib/utils/price'
import { broadcastLiquidation, broadcastBalanceUpdate } from '@/lib/pusher-server'

/**
 * 全口座のロスカットチェックを実行
 */
export async function checkAllAccountsForLiquidation(): Promise<void> {
  const price = getCurrentPrice()
  if (!price) return

  // オープンポジションを持つ口座を取得
  const accountsWithPositions = await prisma.account.findMany({
    where: {
      positions: {
        some: { status: PositionStatus.OPEN },
      },
    },
    include: {
      positions: {
        where: { status: PositionStatus.OPEN },
      },
      user: {
        select: { id: true },
      },
    },
  })

  for (const account of accountsWithPositions) {
    await checkAccountForLiquidation(account, price.bid, price.ask)
  }
}

/**
 * 特定の口座のロスカットチェックを実行
 */
export async function checkAccountForLiquidation(
  account: {
    id: string
    userId: string
    balance: bigint
    leverage: number
    positions: Array<{
      id: string
      side: OrderSide
      quantity: bigint
      entryPrice: bigint
      margin: bigint
    }>
    user: { id: string }
  },
  currentBid: bigint,
  currentAsk: bigint
): Promise<void> {
  // 証拠金維持率を計算
  const metrics = calculateAccountMetrics(
    account.balance,
    account.positions.map((p) => ({
      side: p.side,
      quantity: p.quantity,
      entryPrice: p.entryPrice,
      margin: p.margin,
    })),
    currentBid,
    currentAsk
  )

  // ロスカット水準を取得
  const settings = await prisma.systemSettings.findFirst()
  const liquidationLevel = settings?.liquidationLevel || 20

  // ロスカット判定
  if (shouldLiquidate(metrics.marginLevel, liquidationLevel)) {
    await executeLiquidation(account, currentBid, currentAsk)
  }
}

/**
 * ロスカットを実行
 */
async function executeLiquidation(
  account: {
    id: string
    userId: string
    balance: bigint
    positions: Array<{
      id: string
      side: OrderSide
      quantity: bigint
      entryPrice: bigint
      margin: bigint
    }>
    user: { id: string }
  },
  currentBid: bigint,
  currentAsk: bigint
): Promise<void> {
  const closedPositionIds: string[] = []
  let totalPnl = 0n

  await prisma.$transaction(async (tx) => {
    // 全ポジションを強制決済
    for (const position of account.positions) {
      // 決済価格を決定
      const closePrice = getClosePrice(position.side, currentBid, currentAsk)

      // 損益を計算
      const priceDiff = position.side === OrderSide.BUY
        ? closePrice - position.entryPrice
        : position.entryPrice - closePrice
      const pnl = (priceDiff * position.quantity * 10000n) / (10000n * 1000n)
      totalPnl += pnl

      // 決済注文を作成
      const closeOrder = await tx.order.create({
        data: {
          accountId: account.id,
          symbol: 'GBPJPY',
          side: position.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
          orderType: OrderType.MARKET,
          quantity: position.quantity,
          status: OrderStatus.FILLED,
          filledQuantity: position.quantity,
          filledPrice: closePrice,
          positionId: position.id,
          filledAt: new Date(),
        },
      })

      // 取引履歴を作成
      await tx.trade.create({
        data: {
          accountId: account.id,
          orderId: closeOrder.id,
          positionId: position.id,
          symbol: 'GBPJPY',
          side: position.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
          tradeType: 'CLOSE',
          quantity: position.quantity,
          price: closePrice,
          pnl,
        },
      })

      // ポジションをロスカットとしてクローズ
      await tx.position.update({
        where: { id: position.id },
        data: {
          status: PositionStatus.LIQUIDATED,
          closePrice,
          realizedPnl: pnl,
          closedAt: new Date(),
        },
      })

      closedPositionIds.push(position.id)
    }

    // 口座残高を更新
    let newBalance = account.balance + totalPnl

    // ゼロカット処理：残高がマイナスの場合は0にリセット
    if (newBalance < 0n) {
      await tx.auditLog.create({
        data: {
          userId: account.user.id,
          action: 'ZERO_CUT',
          entityType: 'Account',
          entityId: account.id,
          oldValue: { balance: newBalance.toString() },
          newValue: { balance: '0' },
        },
      })
      newBalance = 0n
    }

    await tx.account.update({
      where: { id: account.id },
      data: {
        balance: newBalance,
        equity: newBalance,
        usedMargin: 0n,
        freeMargin: newBalance,
      },
    })

    // マージンコール記録
    await tx.auditLog.create({
      data: {
        userId: account.user.id,
        action: 'LIQUIDATION',
        entityType: 'Account',
        entityId: account.id,
        newValue: {
          positionsClosed: closedPositionIds.length,
          totalPnl: totalPnl.toString(),
          newBalance: newBalance.toString(),
        },
      },
    })
  })

  // リアルタイム通知
  await broadcastLiquidation(account.user.id, closedPositionIds, totalPnl)

  // 残高更新通知
  const updatedAccount = await prisma.account.findUnique({
    where: { id: account.id },
  })
  if (updatedAccount) {
    await broadcastBalanceUpdate(account.id, {
      balance: updatedAccount.balance,
      equity: updatedAccount.equity,
      usedMargin: updatedAccount.usedMargin,
      freeMargin: updatedAccount.freeMargin,
      marginLevel: null,
    })
  }
}

/**
 * ゼロカット処理（口座残高がマイナスの場合0にリセット）
 */
export async function processZeroCut(accountId: string): Promise<void> {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
  })

  if (account && account.balance < 0n) {
    await prisma.$transaction(async (tx) => {
      await tx.account.update({
        where: { id: accountId },
        data: {
          balance: 0n,
          equity: 0n,
          freeMargin: 0n,
        },
      })

      await tx.auditLog.create({
        data: {
          userId: account.userId,
          action: 'ZERO_CUT',
          entityType: 'Account',
          entityId: accountId,
          oldValue: { balance: account.balance.toString() },
          newValue: { balance: '0' },
        },
      })
    })
  }
}
