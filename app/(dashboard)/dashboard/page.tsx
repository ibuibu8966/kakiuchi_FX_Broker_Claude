'use client'

import { useSession } from 'next-auth/react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Wallet, TrendingUp, Shield, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const { data: session } = useSession()

  // TODO: 実際のデータをAPIから取得
  const accountData = {
    balance: '¥0',
    equity: '¥0',
    usedMargin: '¥0',
    freeMargin: '¥0',
    marginLevel: '--%',
    openPositions: 0,
    pendingOrders: 0,
    todayPnl: '¥0',
    todayPnlPercent: '0.00%',
    todayPnlPositive: true,
  }

  const kycStatus = session?.user?.kycStatus || 'PENDING'
  const isKycVerified = kycStatus === 'VERIFIED'

  return (
    <div className="space-y-6">
      {/* KYC警告 */}
      {!isKycVerified && (
        <div className="p-4 rounded-lg bg-yellow-900/30 border border-yellow-700">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-yellow-500" />
            <div>
              <p className="font-medium text-yellow-500">本人確認が必要です</p>
              <p className="text-sm text-yellow-600">
                取引を開始するには、本人確認書類の提出が必要です。
                <Link href="/kyc" className="ml-1 underline hover:no-underline">
                  KYC認証へ進む
                </Link>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 口座サマリー */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">口座残高</p>
                <p className="text-2xl font-bold">{accountData.balance}</p>
              </div>
              <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center">
                <Wallet className="w-6 h-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">有効証拠金</p>
                <p className="text-2xl font-bold">{accountData.equity}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-600/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">証拠金維持率</p>
                <p className="text-2xl font-bold">{accountData.marginLevel}</p>
              </div>
              <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-purple-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">本日の損益</p>
                <p className={`text-2xl font-bold ${accountData.todayPnlPositive ? 'text-profit' : 'text-loss'}`}>
                  {accountData.todayPnl}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                accountData.todayPnlPositive ? 'bg-emerald-600/20' : 'bg-red-600/20'
              }`}>
                {accountData.todayPnlPositive ? (
                  <ArrowUpRight className="w-6 h-6 text-emerald-500" />
                ) : (
                  <ArrowDownRight className="w-6 h-6 text-red-500" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 詳細情報 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 証拠金情報 */}
        <Card>
          <CardHeader>
            <CardTitle>証拠金情報</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4">
              <div className="flex justify-between">
                <dt className="text-gray-400">口座残高</dt>
                <dd className="font-medium">{accountData.balance}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-400">有効証拠金</dt>
                <dd className="font-medium">{accountData.equity}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-400">使用中証拠金</dt>
                <dd className="font-medium">{accountData.usedMargin}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-400">余剰証拠金</dt>
                <dd className="font-medium">{accountData.freeMargin}</dd>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-4">
                <dt className="text-gray-400">証拠金維持率</dt>
                <dd className="font-medium">{accountData.marginLevel}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* クイックアクション */}
        <Card>
          <CardHeader>
            <CardTitle>クイックアクション</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Link
                href="/trade"
                className={`p-4 rounded-lg border border-gray-800 hover:border-blue-600 hover:bg-blue-600/10 transition-colors text-center ${
                  !isKycVerified ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <TrendingUp className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                <p className="font-medium">取引する</p>
              </Link>

              <Link
                href="/deposit"
                className="p-4 rounded-lg border border-gray-800 hover:border-emerald-600 hover:bg-emerald-600/10 transition-colors text-center"
              >
                <ArrowDownRight className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                <p className="font-medium">入金する</p>
              </Link>

              <Link
                href="/positions"
                className="p-4 rounded-lg border border-gray-800 hover:border-purple-600 hover:bg-purple-600/10 transition-colors text-center"
              >
                <Wallet className="w-8 h-8 mx-auto mb-2 text-purple-500" />
                <p className="font-medium">ポジション</p>
              </Link>

              <Link
                href="/history"
                className="p-4 rounded-lg border border-gray-800 hover:border-orange-600 hover:bg-orange-600/10 transition-colors text-center"
              >
                <Shield className="w-8 h-8 mx-auto mb-2 text-orange-500" />
                <p className="font-medium">取引履歴</p>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* アクティブポジション */}
      <Card>
        <CardHeader>
          <CardTitle>アクティブポジション</CardTitle>
        </CardHeader>
        <CardContent>
          {accountData.openPositions > 0 ? (
            <div>
              {/* ポジション一覧がここに表示される */}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>現在オープンポジションはありません</p>
              {isKycVerified && (
                <Link href="/trade" className="text-blue-500 hover:underline mt-2 inline-block">
                  取引を始める
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
