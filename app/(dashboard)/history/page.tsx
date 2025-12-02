import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { bigIntToAmount, bigIntToPrice, bigIntToLots } from '@/lib/utils/bigint'
import { formatAmount, formatPrice, formatLots, formatPnL } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

async function getTrades(userId: string) {
  const trades = await prisma.trade.findMany({
    where: {
      position: {
        account: {
          userId,
        },
      },
    },
    include: {
      position: {
        select: {
          side: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 100,
  })

  return trades
}

async function getTransactionHistory(userId: string) {
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      status: 'COMPLETED',
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 50,
  })

  return transactions
}

export default async function HistoryPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    return null
  }

  const [trades, transactions] = await Promise.all([
    getTrades(session.user.id),
    getTransactionHistory(session.user.id),
  ])

  // 統計を計算
  const totalTrades = trades.length
  const totalPnL = trades.reduce(
    (sum, trade) => sum + bigIntToAmount(trade.pnl),
    0
  )
  const winningTrades = trades.filter((t) => t.pnl > 0n).length
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">取引履歴</h1>
        <p className="text-gray-500">過去の取引と入出金履歴</p>
      </div>

      {/* 統計カード */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">総取引数</p>
            <p className="text-2xl font-bold">{totalTrades}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">総損益</p>
            <p className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatPnL(totalPnL)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">勝率</p>
            <p className="text-2xl font-bold">{winRate.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">勝敗</p>
            <p className="text-2xl font-bold">
              <span className="text-profit">{winningTrades}</span>
              <span className="text-gray-500"> / </span>
              <span className="text-loss">{totalTrades - winningTrades}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 取引履歴 */}
      <Card>
        <CardHeader>
          <CardTitle>約定履歴</CardTitle>
        </CardHeader>
        <CardContent>
          {trades.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              取引履歴はありません
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700 text-left text-sm text-gray-500">
                    <th className="pb-3 pr-4">日時</th>
                    <th className="pb-3 pr-4">種別</th>
                    <th className="pb-3 pr-4">ロット</th>
                    <th className="pb-3 pr-4">価格</th>
                    <th className="pb-3">損益</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((trade) => (
                    <tr key={trade.id} className="border-b border-gray-800">
                      <td className="py-3 pr-4 text-sm text-gray-400">
                        {new Date(trade.createdAt).toLocaleString('ja-JP', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2 py-0.5 text-xs rounded ${
                            trade.position.side === 'BUY'
                              ? 'bg-buy/20 text-buy'
                              : 'bg-sell/20 text-sell'
                          }`}
                        >
                          {trade.position.side}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-sm">
                        {formatLots(bigIntToLots(trade.quantity))}
                      </td>
                      <td className="py-3 pr-4 text-sm">
                        {formatPrice(bigIntToPrice(trade.price))}
                      </td>
                      <td className={`py-3 font-medium ${
                        trade.pnl >= 0n ? 'text-profit' : 'text-loss'
                      }`}>
                        {formatPnL(bigIntToAmount(trade.pnl))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 入出金履歴 */}
      <Card>
        <CardHeader>
          <CardTitle>入出金履歴</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              入出金履歴はありません
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700 text-left text-sm text-gray-500">
                    <th className="pb-3 pr-4">日時</th>
                    <th className="pb-3 pr-4">種別</th>
                    <th className="pb-3">金額</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-gray-800">
                      <td className="py-3 pr-4 text-sm text-gray-400">
                        {new Date(transaction.createdAt).toLocaleString('ja-JP', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                        })}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2 py-0.5 text-xs rounded ${
                            transaction.type === 'DEPOSIT'
                              ? 'bg-green-600/20 text-green-400'
                              : 'bg-red-600/20 text-red-400'
                          }`}
                        >
                          {transaction.type === 'DEPOSIT' ? '入金' : '出金'}
                        </span>
                      </td>
                      <td className={`py-3 font-medium ${
                        transaction.type === 'DEPOSIT' ? 'text-profit' : 'text-loss'
                      }`}>
                        {transaction.type === 'DEPOSIT' ? '+' : '-'}
                        {formatAmount(bigIntToAmount(transaction.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
