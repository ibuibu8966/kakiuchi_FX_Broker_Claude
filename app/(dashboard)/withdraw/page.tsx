'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatAmount } from '@/lib/utils/format'

interface AccountInfo {
  freeMargin: number
}

export default function WithdrawPage() {
  const router = useRouter()
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [amount, setAmount] = useState('')
  const [bankInfo, setBankInfo] = useState({
    bankName: '',
    branchName: '',
    accountType: 'ordinary',
    accountNumber: '',
    accountHolder: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetch('/api/account')
      .then((res) => res.json())
      .then((data) => setAccount(data.account))
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('有効な金額を入力してください')
      return
    }

    if (numAmount < 1000) {
      setError('最小出金額は1,000円です')
      return
    }

    if (account && numAmount > account.freeMargin) {
      setError('出金可能額を超えています')
      return
    }

    if (!bankInfo.bankName || !bankInfo.branchName || !bankInfo.accountNumber || !bankInfo.accountHolder) {
      setError('銀行情報を全て入力してください')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WITHDRAWAL',
          amount: numAmount,
          bankInfo,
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
              <h2 className="text-xl font-bold">出金申請を受け付けました</h2>
              <p className="text-gray-400">
                管理者の承認後、ご指定の口座に振り込まれます。
                通常1-3営業日以内に処理されます。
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
        <h1 className="text-2xl font-bold">出金申請</h1>
        <p className="text-gray-500">口座からの出金を申請します</p>
      </div>

      {account && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">出金可能額</span>
              <span className="text-xl font-bold text-profit">
                {formatAmount(account.freeMargin)}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>出金情報</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 rounded-lg bg-red-900/50 border border-red-800 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="amount">出金金額（円）</Label>
              <Input
                id="amount"
                type="number"
                min="1000"
                max={account?.freeMargin}
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="出金金額を入力"
              />
            </div>

            <div className="border-t border-gray-700 pt-4">
              <h4 className="font-medium mb-4">振込先口座情報</h4>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bankName">銀行名</Label>
                    <Input
                      id="bankName"
                      value={bankInfo.bankName}
                      onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                      placeholder="○○銀行"
                    />
                  </div>
                  <div>
                    <Label htmlFor="branchName">支店名</Label>
                    <Input
                      id="branchName"
                      value={bankInfo.branchName}
                      onChange={(e) => setBankInfo({ ...bankInfo, branchName: e.target.value })}
                      placeholder="△△支店"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="accountType">口座種別</Label>
                    <select
                      id="accountType"
                      value={bankInfo.accountType}
                      onChange={(e) => setBankInfo({ ...bankInfo, accountType: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="ordinary">普通</option>
                      <option value="current">当座</option>
                      <option value="savings">貯蓄</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="accountNumber">口座番号</Label>
                    <Input
                      id="accountNumber"
                      value={bankInfo.accountNumber}
                      onChange={(e) => setBankInfo({ ...bankInfo, accountNumber: e.target.value })}
                      placeholder="1234567"
                      maxLength={8}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="accountHolder">口座名義（カタカナ）</Label>
                  <Input
                    id="accountHolder"
                    value={bankInfo.accountHolder}
                    onChange={(e) => setBankInfo({ ...bankInfo, accountHolder: e.target.value })}
                    placeholder="ヤマダ タロウ"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-yellow-900/30 border border-yellow-800 text-yellow-400 text-sm">
              <p>※ 出金手数料: 無料</p>
              <p>※ 処理日数: 1〜3営業日</p>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || !amount}
              isLoading={isSubmitting}
              className="w-full"
            >
              出金を申請する
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
