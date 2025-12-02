'use client'

import { useEffect, useState, useCallback } from 'react'
import { getPusherClient, CHANNELS, EVENTS, PriceData } from '@/lib/pusher-client'

interface Price {
  bid: number
  ask: number
  spread: number
  timestamp: number
}

/**
 * リアルタイム価格を取得するフック
 */
export function usePrices() {
  const [price, setPrice] = useState<Price | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let pusher: ReturnType<typeof getPusherClient> | null = null

    try {
      pusher = getPusherClient()

      const channel = pusher.subscribe(CHANNELS.PRICES)

      channel.bind('pusher:subscription_succeeded', () => {
        setIsConnected(true)
        setError(null)
      })

      channel.bind('pusher:subscription_error', (err: unknown) => {
        console.error('Pusher subscription error:', err)
        setIsConnected(false)
        setError('価格配信への接続に失敗しました')
      })

      channel.bind(EVENTS.PRICE_UPDATE, (data: PriceData) => {
        if (data.symbol === 'GBPJPY') {
          // BigInt文字列を数値に変換（×10000を戻す）
          const bid = parseInt(data.bid, 10) / 10000
          const ask = parseInt(data.ask, 10) / 10000
          const spread = (ask - bid) * 100 // pips換算

          setPrice({
            bid,
            ask,
            spread,
            timestamp: data.timestamp,
          })
        }
      })
    } catch (err) {
      console.error('Pusher connection error:', err)
      setError('リアルタイム接続の初期化に失敗しました')
    }

    return () => {
      if (pusher) {
        pusher.unsubscribe(CHANNELS.PRICES)
      }
    }
  }, [])

  return { price, isConnected, error }
}

/**
 * 価格が古くないかチェック
 */
export function isPriceStale(timestamp: number, maxAgeMs: number = 5000): boolean {
  return Date.now() - timestamp > maxAgeMs
}
