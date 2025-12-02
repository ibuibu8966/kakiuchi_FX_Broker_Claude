'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function DepositPage() {
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const quickAmounts = [10000, 50000, 100000, 500000]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('有効な金額を入力してください')
      return
    }

    if (numAmount < 1000) {
      setError('最小入金額は1,000円です')
      return
    }

    if (numAmount > 10000000) {
      setError('最大入金額は10,000,000円です')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'DEPOSIT',
          amount: numAmount,
        }),
      })

      if (response.ok) {
        setSuccess(true)
      } else {
        const data = await response.json()
        setError(data.error || '申請に失敗しました')
      }
    } catch (err) {
      setError('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto bg-green-600/20 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold">入金申請を受け付けました</h2>
              <p className="text-gray-400">
                管理者の承認後、口座に反映されます。
                しばらくお待ちください。
              </p>
              <Button onClick={() => router.push('/dashboard')}>
                ダッシュボードに戻る
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">入金申請</h1>
        <p className="text-gray-500">口座への入金を申請します</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>入金金額</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 rounded-lg bg-red-900/50 border border-red-800 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="amount">金額（円）</Label>
              <Input
                id="amount"
                type="number"
                min="1000"
                max="10000000"
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="入金金額を入力"
              />
            </div>

            {/* クイック選択 */}
            <div className="grid grid-cols-2 gap-2">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmount(amt.toString())}
                  className={`py-2 text-sm rounded border transition-colors ${
                    amount === amt.toString()
                      ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {amt.toLocaleString()}円
                </button>
              ))}
            </div>

            <div className="p-4 rounded-lg bg-gray-800 text-sm space-y-2">
              <h4 className="font-medium">入金方法</h4>
              <p className="text-gray-400">
                申請後、以下の口座にお振込みください。
                入金確認後、口座に反映されます。
              </p>
              <div className="mt-3 p-3 bg-gray-900 rounded text-xs">
                <p>銀行名: ○○銀行</p>
                <p>支店名: △△支店</p>
                <p>口座種別: 普通</p>
                <p>口座番号: 1234567</p>
                <p>口座名義: カキウチエフエックス</p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || !amount}
              isLoading={isSubmitting}
              className="w-full"
            >
              入金を申請する
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
