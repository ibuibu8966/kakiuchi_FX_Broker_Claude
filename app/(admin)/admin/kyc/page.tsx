import Link from 'next/link'
import prisma from '@/lib/prisma'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

async function getPendingKyc() {
  const users = await prisma.user.findMany({
    where: {
      kycStatus: 'SUBMITTED',
    },
    select: {
      id: true,
      email: true,
      name: true,
      kycStatus: true,
      kycDocuments: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: 'asc',
    },
  })

  return users
}

async function getRecentKyc() {
  const users = await prisma.user.findMany({
    where: {
      kycStatus: {
        in: ['VERIFIED', 'REJECTED'],
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      kycStatus: true,
      updatedAt: true,
    },
    orderBy: {
      updatedAt: 'desc',
    },
    take: 10,
  })

  return users
}

export default async function KycAdminPage() {
  const [pendingKyc, recentKyc] = await Promise.all([
    getPendingKyc(),
    getRecentKyc(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">KYC審査</h1>
        <p className="text-gray-500">本人確認書類の審査</p>
      </div>

      {/* 審査待ち */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            審査待ち
            {pendingKyc.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-yellow-600 rounded-full">
                {pendingKyc.length}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingKyc.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              審査待ちのKYC申請はありません
            </p>
          ) : (
            <div className="space-y-3">
              {pendingKyc.map((user) => (
                <Link
                  key={user.id}
                  href={`/admin/kyc/${user.id}`}
                  className="block p-4 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{user.name || '名前未設定'}</p>
                      <p className="text-sm text-gray-400">{user.email}</p>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-1 text-xs bg-yellow-600/20 text-yellow-400 rounded">
                        審査待ち
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(user.createdAt).toLocaleDateString('ja-JP')}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 最近の審査 */}
      <Card>
        <CardHeader>
          <CardTitle>最近の審査結果</CardTitle>
        </CardHeader>
        <CardContent>
          {recentKyc.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              審査履歴はありません
            </p>
          ) : (
            <div className="space-y-3">
              {recentKyc.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50"
                >
                  <div>
                    <p className="font-medium">{user.name || '名前未設定'}</p>
                    <p className="text-sm text-gray-400">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`px-2 py-1 text-xs rounded ${
                        user.kycStatus === 'VERIFIED'
                          ? 'bg-green-600/20 text-green-400'
                          : 'bg-red-600/20 text-red-400'
                      }`}
                    >
                      {user.kycStatus === 'VERIFIED' ? '承認済み' : '却下'}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(user.updatedAt).toLocaleDateString('ja-JP')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
