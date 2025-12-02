import Pusher from 'pusher'

let pusherInstance: Pusher | null = null

/**
 * Pusherサーバークライアントのシングルトンインスタンスを取得
 */
export function getPusherServer(): Pusher {
  if (!pusherInstance) {
    if (!process.env.PUSHER_APP_ID || !process.env.PUSHER_SECRET) {
      throw new Error('Pusher server credentials are not defined')
    }

    pusherInstance = new Pusher({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET,
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'ap3',
      useTLS: true,
    })
  }

  return pusherInstance
}

// 再エクスポート
export { CHANNELS, EVENTS } from './pusher-client'
export type { PriceData, PositionUpdateData, BalanceUpdateData } from './pusher-client'

/**
 * 価格更新を配信
 */
export async function broadcastPriceUpdate(
  symbol: string,
  bid: bigint,
  ask: bigint
): Promise<void> {
  const pusher = getPusherServer()
  await pusher.trigger('prices', 'price-update', {
    symbol,
    bid: bid.toString(),
    ask: ask.toString(),
    timestamp: Date.now(),
  })
}

/**
 * ユーザー固有のイベントを配信
 */
export async function broadcastToUser(
  userId: string,
  event: string,
  data: Record<string, unknown>
): Promise<void> {
  const pusher = getPusherServer()
  await pusher.trigger(`private-user-${userId}`, event, data)
}

/**
 * 口座固有のイベントを配信
 */
export async function broadcastToAccount(
  accountId: string,
  event: string,
  data: Record<string, unknown>
): Promise<void> {
  const pusher = getPusherServer()
  await pusher.trigger(`private-account-${accountId}`, event, data)
}

/**
 * ポジション更新を配信
 */
export async function broadcastPositionUpdate(
  userId: string,
  type: 'opened' | 'closed' | 'updated' | 'liquidated',
  positionData: {
    positionId: string
    symbol: string
    side: 'BUY' | 'SELL'
    quantity: bigint
    entryPrice?: bigint
    closePrice?: bigint
    pnl?: bigint
  }
): Promise<void> {
  await broadcastToUser(userId, 'position-update', {
    type,
    positionId: positionData.positionId,
    symbol: positionData.symbol,
    side: positionData.side,
    quantity: positionData.quantity.toString(),
    entryPrice: positionData.entryPrice?.toString(),
    closePrice: positionData.closePrice?.toString(),
    pnl: positionData.pnl?.toString(),
  })
}

/**
 * 残高更新を配信
 */
export async function broadcastBalanceUpdate(
  accountId: string,
  balanceData: {
    balance: bigint
    equity: bigint
    usedMargin: bigint
    freeMargin: bigint
    marginLevel: number | null
  }
): Promise<void> {
  await broadcastToAccount(accountId, 'balance-update', {
    balance: balanceData.balance.toString(),
    equity: balanceData.equity.toString(),
    usedMargin: balanceData.usedMargin.toString(),
    freeMargin: balanceData.freeMargin.toString(),
    marginLevel: balanceData.marginLevel,
  })
}

/**
 * ロスカット通知を配信
 */
export async function broadcastLiquidation(
  userId: string,
  positionIds: string[],
  totalLoss: bigint
): Promise<void> {
  await broadcastToUser(userId, 'liquidation', {
    positionIds,
    totalLoss: totalLoss.toString(),
    timestamp: Date.now(),
  })
}
