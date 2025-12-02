'use client'

import Pusher from 'pusher-js'

let pusherInstance: Pusher | null = null

/**
 * Pusherクライアントのシングルトンインスタンスを取得
 */
export function getPusherClient(): Pusher {
  if (!pusherInstance) {
    if (!process.env.NEXT_PUBLIC_PUSHER_KEY) {
      throw new Error('NEXT_PUBLIC_PUSHER_KEY is not defined')
    }

    pusherInstance = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'ap3',
      forceTLS: true,
    })
  }

  return pusherInstance
}

// チャンネル名定数
export const CHANNELS = {
  // 価格データチャンネル
  PRICES: 'prices',
  // ユーザー固有チャンネル（ポジション更新、アラートなど）
  user: (userId: string) => `private-user-${userId}`,
  // 口座固有チャンネル（残高更新など）
  account: (accountId: string) => `private-account-${accountId}`,
} as const

// イベント名定数
export const EVENTS = {
  // 価格更新
  PRICE_UPDATE: 'price-update',
  // ポジション更新
  POSITION_UPDATE: 'position-update',
  // 注文更新
  ORDER_UPDATE: 'order-update',
  // 残高更新
  BALANCE_UPDATE: 'balance-update',
  // アラート発火
  ALERT_TRIGGERED: 'alert-triggered',
  // ロスカット通知
  LIQUIDATION: 'liquidation',
} as const

// 価格データの型
export interface PriceData {
  symbol: string
  bid: string // BigIntはJSONで文字列として送信
  ask: string
  timestamp: number
}

// ポジション更新データの型
export interface PositionUpdateData {
  type: 'opened' | 'closed' | 'updated' | 'liquidated'
  positionId: string
  symbol: string
  side: 'BUY' | 'SELL'
  quantity: string
  entryPrice?: string
  closePrice?: string
  pnl?: string
}

// 残高更新データの型
export interface BalanceUpdateData {
  balance: string
  equity: string
  usedMargin: string
  freeMargin: string
  marginLevel: number | null
}
