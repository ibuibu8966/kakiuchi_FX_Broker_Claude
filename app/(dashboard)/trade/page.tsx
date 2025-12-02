'use client'

import { useState } from 'react'
import { PriceChart } from '@/components/charts/price-chart'
import { PriceDisplay } from '@/components/trading/price-display'
import { OrderForm } from '@/components/trading/order-form'
import { PositionList } from '@/components/trading/position-list'
import { AccountSummary } from '@/components/trading/account-summary'

export default function TradePage() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleOrderSuccess = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">取引</h1>
        <p className="text-gray-500">GBP/JPY</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左側: チャート */}
        <div className="lg:col-span-2 space-y-6">
          {/* 価格チャート */}
          <PriceChart />

          {/* 価格表示 */}
          <PriceDisplay />

          {/* ポジションリスト */}
          <PositionList
            key={`positions-${refreshKey}`}
            onPositionClose={handleOrderSuccess}
          />
        </div>

        {/* 右側: 注文フォーム & 口座情報 */}
        <div className="space-y-6">
          {/* 口座情報 */}
          <AccountSummary key={`account-${refreshKey}`} />

          {/* 注文フォーム */}
          <OrderForm onOrderSuccess={handleOrderSuccess} />
        </div>
      </div>
    </div>
  )
}
