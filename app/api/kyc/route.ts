import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { uploadKycDocument } from '@/lib/supabase'

/**
 * KYC申請API
 *
 * POST /api/kyc
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const userId = session.user.id

    // 既に提出済みまたは承認済みの場合はエラー
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { kycStatus: true },
    })

    if (user?.kycStatus === 'SUBMITTED') {
      return NextResponse.json(
        { error: '既に審査中です' },
        { status: 400 }
      )
    }

    if (user?.kycStatus === 'VERIFIED') {
      return NextResponse.json(
        { error: '既に承認済みです' },
        { status: 400 }
      )
    }

    // FormDataを解析
    const formData = await req.formData()

    const postalCode = formData.get('postalCode') as string
    const prefecture = formData.get('prefecture') as string
    const city = formData.get('city') as string
    const address1 = formData.get('address1') as string
    const address2 = formData.get('address2') as string | null
    const idDocumentType = formData.get('idDocumentType') as string
    const addressDocumentType = formData.get('addressDocumentType') as string
    const idDocument = formData.get('idDocument') as File
    const addressDocument = formData.get('addressDocument') as File

    // バリデーション
    if (!postalCode || !prefecture || !city || !address1) {
      return NextResponse.json(
        { error: '住所情報を入力してください' },
        { status: 400 }
      )
    }

    if (!idDocumentType || !idDocument) {
      return NextResponse.json(
        { error: '身分証明書をアップロードしてください' },
        { status: 400 }
      )
    }

    if (!addressDocumentType || !addressDocument) {
      return NextResponse.json(
        { error: '住所確認書類をアップロードしてください' },
        { status: 400 }
      )
    }

    // ファイルをSupabase Storageにアップロード
    let idDocumentUrl: string
    let addressDocumentUrl: string

    try {
      idDocumentUrl = await uploadKycDocument(userId, idDocument, 'id-document')
      addressDocumentUrl = await uploadKycDocument(userId, addressDocument, 'address-document')
    } catch (uploadError) {
      console.error('File upload error:', uploadError)
      return NextResponse.json(
        { error: 'ファイルのアップロードに失敗しました' },
        { status: 500 }
      )
    }

    // ユーザー情報を更新
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          postalCode,
          prefecture,
          city,
          address1,
          address2: address2 || null,
          idDocumentType: idDocumentType as any,
          idDocumentUrl,
          addressDocumentType: addressDocumentType as any,
          addressDocumentUrl,
          kycStatus: 'SUBMITTED',
          kycSubmittedAt: new Date(),
          kycRejectedReason: null, // 再提出の場合はリセット
        },
      })

      // 監査ログ
      await tx.auditLog.create({
        data: {
          userId,
          action: 'KYC_SUBMITTED',
          entityType: 'User',
          entityId: userId,
          newValue: {
            idDocumentType,
            addressDocumentType,
            address: `${prefecture}${city}${address1}`,
          },
        },
      })
    })

    return NextResponse.json(
      { message: 'KYC申請を受け付けました' },
      { status: 200 }
    )
  } catch (error) {
    console.error('KYC submission error:', error)
    return NextResponse.json(
      { error: 'KYC申請に失敗しました' },
      { status: 500 }
    )
  }
}

/**
 * KYCステータス取得API
 *
 * GET /api/kyc
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        kycStatus: true,
        kycSubmittedAt: true,
        kycVerifiedAt: true,
        kycRejectedReason: true,
        postalCode: true,
        prefecture: true,
        city: true,
        address1: true,
        address2: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      )
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('KYC status error:', error)
    return NextResponse.json(
      { error: 'KYCステータスの取得に失敗しました' },
      { status: 500 }
    )
  }
}
