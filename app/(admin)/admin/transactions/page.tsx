import prisma from '@/lib/prisma'
import { bigIntToAmount } from '@/lib/utils/bigint'
import { formatAmount } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { TransactionActions } from '@/components/admin/transaction-actions'

async function getPendingTransactions() {
  const transactions = await prisma.transaction.findMany({
    where: {
      status: 'PENDING',
    },
    include: {
      user: {
        select: {
          email: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  })

  return transactions
}

async function getRecentTransactions() {
  const transactions = await prisma.transaction.findMany({
    where: {
      status: {
        in: ['COMPLETED', 'REJECTED'],
      },
    },
    include: {
      user: {
        select: {
          email: true,
          name: true,
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
    take: 20,
  })

  return transactions
}

export default async function TransactionsAdminPage() {
  const [pendingTransactions, recentTransactions] = await Promise.all([
    getPendingTransactions(),
    getRecentTransactions(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">入出金管理</h1>
        <p className="text-gray-500">入金・出金申請の管理</p>
      </div>

      {/* 申請待ち */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            申請待ち
            {pendingTransactions.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-yellow-600 rounded-full">
                {pendingTransactions.length}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingTransactions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              申請待ちの入出金はありません
            </p>
          ) : (
            <div className="space-y-4">
              {pendingTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="p-4 rounded-lg bg-gray-800 border border-gray-700"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-1 text-xs rounded ${
                          transaction.type === 'DEPOSIT'
                            ? 'bg-green-600/20 text-green-400'
                            : 'bg-red-600/20 text-red-400'
                        }`}
                      >
                        {transaction.type === 'DEPOSIT' ? '入金' : '出金'}
                      </span>
                      <span className="text-xl font-bold">
                        {formatAmount(bigIntToAmount(transaction.amount))}
                      </span>
                    </div>
                    <TransactionActions transactionId={transaction.id} />
                  </div>
                  <div className="text-sm text-gray-400">
                    <p>{transaction.user.name || transaction.user.email}</p>
                    <p className="text-xs">
                      {new Date(transaction.createdAt).toLocaleString('ja-JP')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 最近の処理 */}
      <Card>
        <CardHeader>
          <CardTitle>最近の処理</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              処理履歴はありません
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700 text-left text-sm text-gray-500">
                    <th className="pb-3 pr-4">種別</th>
                    <th className="pb-3 pr-4">ユーザー</th>
                    <th className="pb-3 pr-4">金額</th>
                    <th className="pb-3 pr-4">ステータス</th>
                    <th className="pb-3">処理日</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-gray-800">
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
                      <td className="py-3 pr-4 text-sm">
                        {transaction.user.name || transaction.user.email}
                      </td>
                      <td className="py-3 pr-4 font-medium">
                        {formatAmount(bigIntToAmount(transaction.amount))}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2 py-0.5 text-xs rounded ${
                            transaction.status === 'COMPLETED'
                              ? 'bg-green-600/20 text-green-400'
                              : 'bg-red-600/20 text-red-400'
                          }`}
                        >
                          {transaction.status === 'COMPLETED' ? '完了' : '却下'}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-gray-400">
                        {new Date(transaction.updatedAt).toLocaleString('ja-JP')}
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
