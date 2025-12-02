'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { AddressForm } from '@/components/kyc/address-form'
import { DocumentUpload } from '@/components/kyc/document-upload'
import { formatKycStatus } from '@/lib/utils/format'
import { CheckCircle, Clock, XCircle, AlertTriangle } from 'lucide-react'

// バリデーションスキーマ
const kycFormSchema = z.object({
  postalCode: z
    .string()
    .min(1, '郵便番号を入力してください')
    .regex(/^\d{3}-?\d{4}$/, '郵便番号の形式が正しくありません'),
  prefecture: z.string().min(1, '都道府県を選択してください'),
  city: z.string().min(1, '市区町村を入力してください'),
  address1: z.string().min(1, '番地を入力してください'),
  address2: z.string().optional(),
  idDocumentType: z.enum(['DRIVERS_LICENSE', 'PASSPORT', 'MY_NUMBER_CARD', 'RESIDENCE_CARD'], {
    errorMap: () => ({ message: '身分証明書の種類を選択してください' }),
  }),
  addressDocumentType: z.enum(['UTILITY_BILL', 'BANK_STATEMENT', 'TAX_DOCUMENT', 'RESIDENCE_CERT'], {
    errorMap: () => ({ message: '住所確認書類の種類を選択してください' }),
  }),
})

type KycFormData = z.infer<typeof kycFormSchema>

// 身分証明書タイプのラベル
const ID_DOCUMENT_TYPES = [
  { value: 'DRIVERS_LICENSE', label: '運転免許証' },
  { value: 'PASSPORT', label: 'パスポート' },
  { value: 'MY_NUMBER_CARD', label: 'マイナンバーカード' },
  { value: 'RESIDENCE_CARD', label: '在留カード' },
]

// 住所確認書類タイプのラベル
const ADDRESS_DOCUMENT_TYPES = [
  { value: 'UTILITY_BILL', label: '公共料金請求書' },
  { value: 'BANK_STATEMENT', label: '銀行取引明細書' },
  { value: 'TAX_DOCUMENT', label: '住民税決定通知書' },
  { value: 'RESIDENCE_CERT', label: '住民票' },
]

export default function KycPage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [idDocument, setIdDocument] = useState<File | null>(null)
  const [addressDocument, setAddressDocument] = useState<File | null>(null)

  const kycStatus = session?.user?.kycStatus || 'PENDING'
  const { label: statusLabel, className: statusClassName } = formatKycStatus(kycStatus)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<KycFormData>({
    resolver: zodResolver(kycFormSchema),
  })

  // 既に提出済みまたは承認済みの場合はステータス表示
  if (kycStatus === 'SUBMITTED') {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Clock className="w-16 h-16 mx-auto mb-4 text-blue-500" />
              <h2 className="text-2xl font-bold mb-2">審査中</h2>
              <p className="text-gray-400">
                書類を確認中です。審査完了までしばらくお待ちください。
              </p>
              <p className="text-gray-500 text-sm mt-4">
                通常1〜3営業日以内に審査が完了します。
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (kycStatus === 'VERIFIED') {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-profit" />
              <h2 className="text-2xl font-bold mb-2">認証完了</h2>
              <p className="text-gray-400">
                本人確認が完了しました。取引を開始できます。
              </p>
              <Button
                className="mt-6"
                onClick={() => router.push('/trade')}
              >
                取引を始める
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const onSubmit = async (data: KycFormData) => {
    if (!idDocument || !addressDocument) {
      setError('すべての書類をアップロードしてください')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      // FormDataを作成
      const formData = new FormData()
      formData.append('postalCode', data.postalCode)
      formData.append('prefecture', data.prefecture)
      formData.append('city', data.city)
      formData.append('address1', data.address1)
      if (data.address2) formData.append('address2', data.address2)
      formData.append('idDocumentType', data.idDocumentType)
      formData.append('addressDocumentType', data.addressDocumentType)
      formData.append('idDocument', idDocument)
      formData.append('addressDocument', addressDocument)

      const response = await fetch('/api/kyc', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'KYC申請に失敗しました')
      }

      // セッションを更新
      await update({ kycStatus: 'SUBMITTED' })

      // ページをリロード
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* ステータスバナー */}
      {kycStatus === 'REJECTED' && (
        <div className="p-4 rounded-lg bg-red-900/30 border border-red-700">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
            <div>
              <p className="font-medium text-red-500">審査が却下されました</p>
              <p className="text-sm text-red-400 mt-1">
                書類に不備があったため、再提出が必要です。
                正しい書類をアップロードして再度申請してください。
              </p>
            </div>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>本人確認（KYC）</CardTitle>
          <CardDescription>
            取引を開始するには、本人確認書類の提出が必要です
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {error && (
              <div className="p-3 rounded-lg bg-red-900/50 border border-red-800 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* 住所情報 */}
            <AddressForm register={register} errors={errors} />

            {/* 身分証明書 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">身分証明書</h3>

              <div className="space-y-2">
                <Label htmlFor="idDocumentType">書類の種類</Label>
                <Select
                  id="idDocumentType"
                  error={errors.idDocumentType?.message}
                  {...register('idDocumentType')}
                >
                  <option value="">選択してください</option>
                  {ID_DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </div>

              <DocumentUpload
                label="身分証明書の画像"
                description="顔写真と氏名が確認できる面をアップロードしてください"
                value={idDocument}
                onChange={setIdDocument}
                error={!idDocument && isSubmitting ? '身分証明書をアップロードしてください' : undefined}
              />
            </div>

            {/* 住所確認書類 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">住所確認書類</h3>

              <div className="space-y-2">
                <Label htmlFor="addressDocumentType">書類の種類</Label>
                <Select
                  id="addressDocumentType"
                  error={errors.addressDocumentType?.message}
                  {...register('addressDocumentType')}
                >
                  <option value="">選択してください</option>
                  {ADDRESS_DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </div>

              <DocumentUpload
                label="住所確認書類の画像"
                description="発行日から3ヶ月以内のものをアップロードしてください"
                value={addressDocument}
                onChange={setAddressDocument}
                error={!addressDocument && isSubmitting ? '住所確認書類をアップロードしてください' : undefined}
              />
            </div>

            {/* 注意事項 */}
            <div className="p-4 rounded-lg bg-yellow-900/20 border border-yellow-800/50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                <div className="text-sm text-yellow-500/90">
                  <p className="font-medium mb-1">ご注意</p>
                  <ul className="list-disc list-inside space-y-1 text-yellow-600">
                    <li>すべての文字が鮮明に読み取れる画像をアップロードしてください</li>
                    <li>住所確認書類は発行日から3ヶ月以内のものが有効です</li>
                    <li>書類の四隅が写っている必要があります</li>
                  </ul>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={isSubmitting}
            >
              本人確認を申請する
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
