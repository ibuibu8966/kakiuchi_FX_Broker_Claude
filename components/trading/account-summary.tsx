'use client'

import { useState, useEffect } from 'react'
import { formatAmount, formatMarginLevel } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

interface AccountInfo {
  balance: number
  equity: number
  usedMargin: number
  freeMargin: number
  marginLevel: number | null
  leverage: number
}

export function AccountSummary() {
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchAccount = async () => {
    try {
      const response = await fetch('/api/account')
      if (response.ok) {
        const data = await response.json()
        setAccount(data.account)
      }
    } catch (error) {
      console.error('Failed to fetch account:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAccount()
    // 10秒ごとにアカウント情報を更新
    const interval = setInterval(fetchAccount, 10000)
    return () => clearInterval(interval)
  }, [])

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="text-center text-gray-500">読み込み中...</div>
        </CardContent>
      </Card>
    )
  }

  if (!account) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="text-center text-gray-500">アカウント情報を取得できません</div>
        </CardContent>
      </Card>
    )
  }

  const marginLevelColor = account.marginLevel === null
    ? 'text-gray-400'
    : account.marginLevel > 100
    ? 'text-profit'
    : account.marginLevel > 50
    ? 'text-yellow-400'
    : 'text-loss'

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">口座情報</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500 text-xs">残高</p>
            <p className="font-medium">{formatAmount(account.balance)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">有効証拠金</p>
            <p className={`font-medium ${account.equity >= account.balance ? 'text-profit' : 'text-loss'}`}>
              {formatAmount(account.equity)}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">必要証拠金</p>
            <p className="font-medium">{formatAmount(account.usedMargin)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">余剰証拠金</p>
            <p className="font-medium">{formatAmount(account.freeMargin)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">証拠金維持率</p>
            <p className={`font-medium ${marginLevelColor}`}>
              {formatMarginLevel(account.marginLevel)}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">レバレッジ</p>
            <p className="font-medium">{account.leverage}倍</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
