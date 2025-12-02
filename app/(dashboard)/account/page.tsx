import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { LeverageSelector } from '@/components/account/leverage-selector'

async function getUserData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      accounts: {
        take: 1,
      },
    },
  })

  return user
}

export default async function AccountPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/login')
  }

  const user = await getUserData(session.user.id)

  if (!user) {
    redirect('/login')
  }

  const account = user.accounts[0]

  const kycStatusText = {
    PENDING: '未提出',
    SUBMITTED: '審査中',
    VERIFIED: '承認済み',
    REJECTED: '却下',
  }[user.kycStatus]

  const kycStatusColor = {
    PENDING: 'text-gray-400',
    SUBMITTED: 'text-yellow-400',
    VERIFIED: 'text-green-400',
    REJECTED: 'text-red-400',
  }[user.kycStatus]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">アカウント設定</h1>
        <p className="text-gray-500">プロフィールと取引設定</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* プロフィール */}
        <Card>
          <CardHeader>
            <CardTitle>プロフィール</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">メールアドレス</p>
              <p className="font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">氏名</p>
              <p className="font-medium">{user.name || '未設定'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">登録日</p>
              <p className="font-medium">
                {new Date(user.createdAt).toLocaleDateString('ja-JP', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* KYCステータス */}
        <Card>
          <CardHeader>
            <CardTitle>本人確認</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">ステータス</span>
              <span className={`font-medium ${kycStatusColor}`}>
                {kycStatusText}
              </span>
            </div>
            {user.kycStatus === 'PENDING' && (
              <a
                href="/kyc"
                className="block w-full py-2 text-center bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                本人確認を行う
              </a>
            )}
            {user.kycStatus === 'REJECTED' && (
              <div>
                <p className="text-sm text-red-400 mb-2">
                  却下理由: {(user as any).kycRejectReason || '書類の確認ができませんでした'}
                </p>
                <a
                  href="/kyc"
                  className="block w-full py-2 text-center bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  再提出する
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* レバレッジ設定 */}
        <Card>
          <CardHeader>
            <CardTitle>レバレッジ設定</CardTitle>
          </CardHeader>
          <CardContent>
            {account ? (
              <LeverageSelector
                accountId={account.id}
                currentLeverage={account.leverage}
              />
            ) : (
              <p className="text-gray-500">口座情報が見つかりません</p>
            )}
          </CardContent>
        </Card>

        {/* 口座情報 */}
        <Card>
          <CardHeader>
            <CardTitle>口座情報</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {account ? (
              <>
                <div>
                  <p className="text-sm text-gray-500">口座ID</p>
                  <p className="font-mono text-sm">{account.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">口座タイプ</p>
                  <p className="font-medium">スタンダード</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">通貨</p>
                  <p className="font-medium">JPY</p>
                </div>
              </>
            ) : (
              <p className="text-gray-500">口座情報が見つかりません</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
