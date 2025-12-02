'use client'

import { useState, useEffect } from 'react'
import { usePrices } from '@/lib/hooks/use-prices'
import { formatPrice, formatPnL, formatLots } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Position {
  id: string
  side: 'BUY' | 'SELL'
  quantity: number
  entryPrice: number
  stopLoss: number | null
  takeProfit: number | null
  createdAt: string
}

interface PositionListProps {
  onPositionClose?: () => void
}

export function PositionList({ onPositionClose }: PositionListProps) {
  const { price } = usePrices()
  const [positions, setPositions] = useState<Position[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [closingId, setClosingId] = useState<string | null>(null)

  const fetchPositions = async () => {
    try {
      const response = await fetch('/api/positions')
      if (response.ok) {
        const data = await response.json()
        setPositions(data.positions || [])
      }
    } catch (error) {
      console.error('Failed to fetch positions:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPositions()
    // 30秒ごとにポジションを更新
    const interval = setInterval(fetchPositions, 30000)
    return () => clearInterval(interval)
  }, [])

  const calculatePnL = (position: Position): number => {
    if (!price) return 0
    const currentPrice = position.side === 'BUY' ? price.bid : price.ask
    const priceDiff = position.side === 'BUY'
      ? currentPrice - position.entryPrice
      : position.entryPrice - currentPrice
    // 1ロット = 10,000 GBP, priceDiffはpips
    return priceDiff * position.quantity * 10000
  }

  const closePosition = async (positionId: string) => {
    if (closingId) return
    setClosingId(positionId)

    try {
      const response = await fetch(`/api/positions/${positionId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchPositions()
        onPositionClose?.()
      } else {
        const data = await response.json()
        alert(data.error || '決済に失敗しました')
      }
    } catch (error) {
      console.error('Failed to close position:', error)
      alert('決済に失敗しました')
    } finally {
      setClosingId(null)
    }
  }

  const totalPnL = positions.reduce((sum, pos) => sum + calculatePnL(pos), 0)

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">保有ポジション</CardTitle>
          <span className={`text-sm font-bold ${totalPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
            合計: {formatPnL(totalPnL)}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">
            読み込み中...
          </div>
        ) : positions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            保有ポジションはありません
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((position) => {
              const pnl = calculatePnL(position)
              const currentPrice = price
                ? (position.side === 'BUY' ? price.bid : price.ask)
                : null

              return (
                <div
                  key={position.id}
                  className="p-3 rounded-lg bg-gray-800 border border-gray-700"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          position.side === 'BUY'
                            ? 'bg-buy/20 text-buy'
                            : 'bg-sell/20 text-sell'
                        }`}
                      >
                        {position.side}
                      </span>
                      <span className="text-sm text-gray-400">
                        {formatLots(position.quantity)}
                      </span>
                    </div>
                    <span className={`font-bold ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {formatPnL(pnl)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                    <div>
                      <span className="text-gray-500">エントリー</span>
                      <p className="text-gray-300">{formatPrice(position.entryPrice)}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">現在値</span>
                      <p className="text-gray-300">
                        {currentPrice ? formatPrice(currentPrice) : '---'}
                      </p>
                    </div>
                    {position.stopLoss && (
                      <div>
                        <span className="text-gray-500">S/L</span>
                        <p className="text-loss">{formatPrice(position.stopLoss)}</p>
                      </div>
                    )}
                    {position.takeProfit && (
                      <div>
                        <span className="text-gray-500">T/P</span>
                        <p className="text-profit">{formatPrice(position.takeProfit)}</p>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => closePosition(position.id)}
                    disabled={closingId === position.id}
                    className="w-full"
                  >
                    {closingId === position.id ? '決済中...' : '決済'}
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
