'use client'

import { usePrices, isPriceStale } from '@/lib/hooks/use-prices'
import { cn } from '@/lib/utils/cn'

export function PriceDisplay() {
  const { price, isConnected, error } = usePrices()

  if (error) {
    return (
      <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    )
  }

  if (!price) {
    return (
      <div className="p-6 bg-gray-800 rounded-lg">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
          <span className="text-gray-400">価格を取得中...</span>
        </div>
      </div>
    )
  }

  const isStale = isPriceStale(price.timestamp)

  return (
    <div className={cn(
      'p-6 rounded-lg border',
      isStale
        ? 'bg-yellow-900/20 border-yellow-800'
        : 'bg-gray-800 border-gray-700'
    )}>
      {/* 接続状態 */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-gray-400">GBP/JPY</span>
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-2 h-2 rounded-full',
            isConnected && !isStale ? 'bg-profit' : 'bg-yellow-500'
          )} />
          <span className="text-xs text-gray-500">
            {isConnected && !isStale ? 'LIVE' : isStale ? 'STALE' : 'CONNECTING'}
          </span>
        </div>
      </div>

      {/* 価格表示 */}
      <div className="grid grid-cols-2 gap-4">
        {/* Bid（売り価格） */}
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-1">SELL</p>
          <p className="text-3xl font-bold text-loss">
            {price.bid.toFixed(3)}
          </p>
        </div>

        {/* Ask（買い価格） */}
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-1">BUY</p>
          <p className="text-3xl font-bold text-profit">
            {price.ask.toFixed(3)}
          </p>
        </div>
      </div>

      {/* スプレッド */}
      <div className="mt-4 text-center">
        <span className="text-xs text-gray-500">
          スプレッド: {price.spread.toFixed(1)} pips
        </span>
      </div>

      {/* 価格が古い場合の警告 */}
      {isStale && (
        <div className="mt-4 p-2 bg-yellow-900/30 rounded text-center">
          <span className="text-xs text-yellow-500">
            価格が更新されていません
          </span>
        </div>
      )}
    </div>
  )
}
