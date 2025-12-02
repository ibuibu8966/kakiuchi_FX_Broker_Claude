import { redirect, notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { KycReviewForm } from '@/components/admin/kyc-review-form'

interface KycReviewPageProps {
  params: { id: string }
}

async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      kycStatus: true,
      kycDocuments: true,
      address: true,
      createdAt: true,
    },
  })

  return user
}

export default async function KycReviewPage({ params }: KycReviewPageProps) {
  const user = await getUser(params.id)

  if (!user) {
    notFound()
  }

  if (user.kycStatus !== 'SUBMITTED') {
    redirect('/admin/kyc')
  }

  const address = user.address as {
    postalCode?: string
    prefecture?: string
    city?: string
    address1?: string
    address2?: string
  } | null

  const documents = user.kycDocuments as {
    idDocument?: string
    addressProof?: string
  } | null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <a
          href="/admin/kyc"
          className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </a>
        <div>
          <h1 className="text-2xl font-bold">KYC審査</h1>
          <p className="text-gray-500">{user.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ユーザー情報 */}
        <Card>
          <CardHeader>
            <CardTitle>ユーザー情報</CardTitle>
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

        {/* 住所情報 */}
        <Card>
          <CardHeader>
            <CardTitle>住所情報</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {address ? (
              <>
                <div>
                  <p className="text-sm text-gray-500">郵便番号</p>
                  <p className="font-medium">{address.postalCode || '未入力'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">都道府県</p>
                  <p className="font-medium">{address.prefecture || '未入力'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">市区町村</p>
                  <p className="font-medium">{address.city || '未入力'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">番地</p>
                  <p className="font-medium">{address.address1 || '未入力'}</p>
                </div>
                {address.address2 && (
                  <div>
                    <p className="text-sm text-gray-500">建物名・部屋番号</p>
                    <p className="font-medium">{address.address2}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-gray-500">住所情報が入力されていません</p>
            )}
          </CardContent>
        </Card>

        {/* 本人確認書類 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>本人確認書類</CardTitle>
          </CardHeader>
          <CardContent>
            {documents ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-2">身分証明書</p>
                  {documents.idDocument ? (
                    <div className="aspect-video bg-gray-800 rounded-lg overflow-hidden">
                      <img
                        src={documents.idDocument}
                        alt="身分証明書"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gray-800 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">未アップロード</p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-2">住所確認書類</p>
                  {documents.addressProof ? (
                    <div className="aspect-video bg-gray-800 rounded-lg overflow-hidden">
                      <img
                        src={documents.addressProof}
                        alt="住所確認書類"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gray-800 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">未アップロード</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-gray-500">書類がアップロードされていません</p>
            )}
          </CardContent>
        </Card>

        {/* 審査フォーム */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>審査結果</CardTitle>
          </CardHeader>
          <CardContent>
            <KycReviewForm userId={user.id} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
