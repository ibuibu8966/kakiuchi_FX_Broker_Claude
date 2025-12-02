import Link from 'next/link'
import prisma from '@/lib/prisma'
import { bigIntToAmount } from '@/lib/utils/bigint'
import { formatAmount } from '@/lib/utils/format'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

async function getUsers() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      kycStatus: true,
      createdAt: true,
      accounts: {
        select: {
          id: true,
          balance: true,
          equity: true,
          leverage: true,
        },
        take: 1,
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return users
}

function getKycStatusBadge(status: string) {
  switch (status) {
    case 'PENDING':
      return <span className="px-2 py-0.5 text-xs bg-gray-600 text-gray-300 rounded">未提出</span>
    case 'SUBMITTED':
      return <span className="px-2 py-0.5 text-xs bg-yellow-600/20 text-yellow-400 rounded">審査中</span>
    case 'VERIFIED':
      return <span className="px-2 py-0.5 text-xs bg-green-600/20 text-green-400 rounded">承認済み</span>
    case 'REJECTED':
      return <span className="px-2 py-0.5 text-xs bg-red-600/20 text-red-400 rounded">却下</span>
    default:
      return <span className="px-2 py-0.5 text-xs bg-gray-600 text-gray-300 rounded">{status}</span>
  }
}

export default async function UsersAdminPage() {
  const users = await getUsers()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">ユーザー管理</h1>
        <p className="text-gray-500">登録ユーザー一覧</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ユーザー一覧 ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 text-left text-sm text-gray-500">
                  <th className="pb-3 pr-4">ユーザー</th>
                  <th className="pb-3 pr-4">KYC</th>
                  <th className="pb-3 pr-4">残高</th>
                  <th className="pb-3 pr-4">有効証拠金</th>
                  <th className="pb-3 pr-4">レバレッジ</th>
                  <th className="pb-3 pr-4">登録日</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const account = user.accounts[0]
                  return (
                    <tr key={user.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                      <td className="py-4 pr-4">
                        <div>
                          <p className="font-medium">{user.name || '名前未設定'}</p>
                          <p className="text-sm text-gray-400">{user.email}</p>
                          {user.role === 'ADMIN' && (
                            <span className="px-2 py-0.5 text-xs bg-red-600/20 text-red-400 rounded">
                              管理者
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        {getKycStatusBadge(user.kycStatus)}
                      </td>
                      <td className="py-4 pr-4">
                        {account ? formatAmount(bigIntToAmount(account.balance)) : '-'}
                      </td>
                      <td className="py-4 pr-4">
                        {account ? formatAmount(bigIntToAmount(account.equity)) : '-'}
                      </td>
                      <td className="py-4 pr-4">
                        {account ? `${account.leverage}倍` : '-'}
                      </td>
                      <td className="py-4 pr-4 text-sm text-gray-400">
                        {new Date(user.createdAt).toLocaleDateString('ja-JP')}
                      </td>
                      <td className="py-4">
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          詳細
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
