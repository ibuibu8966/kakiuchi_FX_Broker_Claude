import prisma from '@/lib/prisma'
import { bigIntToAmount } from '@/lib/utils/bigint'
import { formatAmount } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

async function getStats() {
  const [
    totalUsers,
    pendingKyc,
    pendingTransactions,
    totalPositions,
    accounts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { kycStatus: 'SUBMITTED' } }),
    prisma.transaction.count({ where: { status: 'PENDING' } }),
    prisma.position.count({ where: { status: 'OPEN' } }),
    prisma.account.findMany({
      select: { balance: true, equity: true },
    }),
  ])

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + bigIntToAmount(acc.balance),
    0
  )
  const totalEquity = accounts.reduce(
    (sum, acc) => sum + bigIntToAmount(acc.equity),
    0
  )

  return {
    totalUsers,
    pendingKyc,
    pendingTransactions,
    totalPositions,
    totalBalance,
    totalEquity,
  }
}

export default async function AdminDashboard() {
  const stats = await getStats()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">管理者ダッシュボード</h1>
        <p className="text-gray-500">システム概要</p>
      </div>

      {/* 統計カード */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              総ユーザー数
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.totalUsers}</p>
          </CardContent>
        </Card>

        <Card className={stats.pendingKyc > 0 ? 'border-yellow-600' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              KYC審査待ち
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold ${stats.pendingKyc > 0 ? 'text-yellow-400' : ''}`}>
              {stats.pendingKyc}
            </p>
          </CardContent>
        </Card>

        <Card className={stats.pendingTransactions > 0 ? 'border-yellow-600' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              入出金申請待ち
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold ${stats.pendingTransactions > 0 ? 'text-yellow-400' : ''}`}>
              {stats.pendingTransactions}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              オープンポジション
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.totalPositions}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              総預り残高
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatAmount(stats.totalBalance)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              総有効証拠金
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatAmount(stats.totalEquity)}</p>
          </CardContent>
        </Card>
      </div>

      {/* クイックアクション */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>要対応</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.pendingKyc > 0 && (
              <a
                href="/admin/kyc"
                className="flex items-center justify-between p-3 rounded-lg bg-yellow-900/30 border border-yellow-800 hover:bg-yellow-900/50 transition-colors"
              >
                <span className="text-yellow-400">
                  {stats.pendingKyc}件のKYC審査が待機中
                </span>
                <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </a>
            )}
            {stats.pendingTransactions > 0 && (
              <a
                href="/admin/transactions"
                className="flex items-center justify-between p-3 rounded-lg bg-yellow-900/30 border border-yellow-800 hover:bg-yellow-900/50 transition-colors"
              >
                <span className="text-yellow-400">
                  {stats.pendingTransactions}件の入出金申請が待機中
                </span>
                <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </a>
            )}
            {stats.pendingKyc === 0 && stats.pendingTransactions === 0 && (
              <p className="text-gray-500 text-center py-4">
                対応が必要な項目はありません
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>クイックリンク</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a
              href="/admin/users"
              className="block p-3 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
            >
              ユーザー一覧を見る
            </a>
            <a
              href="/admin/settings"
              className="block p-3 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
            >
              システム設定を変更する
            </a>
            <a
              href="/admin/system"
              className="block p-3 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
            >
              システム状態を確認する
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
