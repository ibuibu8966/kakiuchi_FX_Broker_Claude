import prisma from '@/lib/prisma'
import { bigIntToAmount, bigIntToLots } from '@/lib/utils/bigint'
import { formatAmount, formatLots } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

async function getSystemStats() {
  const [
    totalUsers,
    verifiedUsers,
    totalAccounts,
    openPositions,
    todayTrades,
    settings,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { kycStatus: 'VERIFIED' } }),
    prisma.account.count(),
    prisma.position.findMany({
      where: { status: 'OPEN' },
      select: {
        side: true,
        quantity: true,
        entryPrice: true,
      },
    }),
    prisma.trade.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    }),
    prisma.systemSettings.findFirst(),
  ])

  // 総エクスポージャーを計算
  let buyExposure = 0n
  let sellExposure = 0n
  for (const pos of openPositions) {
    const exposure = pos.quantity * pos.entryPrice / 10000n
    if (pos.side === 'BUY') {
      buyExposure += exposure
    } else {
      sellExposure += exposure
    }
  }

  return {
    totalUsers,
    verifiedUsers,
    totalAccounts,
    openPositionsCount: openPositions.length,
    todayTrades,
    buyExposure: bigIntToAmount(buyExposure),
    sellExposure: bigIntToAmount(sellExposure),
    netExposure: bigIntToAmount(buyExposure - sellExposure),
    settings,
  }
}

export default async function SystemAdminPage() {
  const stats = await getSystemStats()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">システム状態</h1>
        <p className="text-gray-500">システム全体の状態監視</p>
      </div>

      {/* システムステータス */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className={stats.settings?.tradingEnabled ? 'border-green-600' : 'border-red-600'}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">取引ステータス</span>
              <span className={`px-2 py-1 text-xs rounded ${
                stats.settings?.tradingEnabled
                  ? 'bg-green-600/20 text-green-400'
                  : 'bg-red-600/20 text-red-400'
              }`}>
                {stats.settings?.tradingEnabled ? '有効' : '停止中'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className={stats.settings?.maintenanceMode ? 'border-yellow-600' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">メンテナンス</span>
              <span className={`px-2 py-1 text-xs rounded ${
                stats.settings?.maintenanceMode
                  ? 'bg-yellow-600/20 text-yellow-400'
                  : 'bg-gray-600/20 text-gray-400'
              }`}>
                {stats.settings?.maintenanceMode ? '実施中' : 'なし'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Price Feed</span>
              <span className="px-2 py-1 text-xs bg-gray-600/20 text-gray-400 rounded">
                確認中...
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">データベース</span>
              <span className="px-2 py-1 text-xs bg-green-600/20 text-green-400 rounded">
                正常
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 統計 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">ユーザー統計</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">総ユーザー数</span>
                <span className="font-bold">{stats.totalUsers}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">KYC承認済み</span>
                <span className="font-bold text-green-400">{stats.verifiedUsers}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">総口座数</span>
                <span className="font-bold">{stats.totalAccounts}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">取引統計</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">オープンポジション</span>
                <span className="font-bold">{stats.openPositionsCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">本日の約定数</span>
                <span className="font-bold">{stats.todayTrades}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">エクスポージャー</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">買い（ロング）</span>
                <span className="font-bold text-buy">{formatAmount(stats.buyExposure)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">売り（ショート）</span>
                <span className="font-bold text-sell">{formatAmount(stats.sellExposure)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-700 pt-2">
                <span className="text-gray-400">ネットエクスポージャー</span>
                <span className={`font-bold ${stats.netExposure >= 0 ? 'text-buy' : 'text-sell'}`}>
                  {formatAmount(stats.netExposure)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 設定概要 */}
      <Card>
        <CardHeader>
          <CardTitle>現在の取引設定</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">スプレッドマークアップ</p>
              <p className="text-lg font-bold">
                {stats.settings ? (stats.settings.spreadMarkup / 10).toFixed(1) : '-'} pips
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">手数料</p>
              <p className="text-lg font-bold">
                {stats.settings?.commission || 0}円/ロット
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">最大レバレッジ</p>
              <p className="text-lg font-bold">
                {stats.settings?.maxLeverage || '-'}倍
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">ロットサイズ範囲</p>
              <p className="text-lg font-bold">
                {stats.settings ? `${(stats.settings.minLotSize / 1000).toFixed(2)} - ${(stats.settings.maxLotSize / 1000).toFixed(0)}` : '-'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
