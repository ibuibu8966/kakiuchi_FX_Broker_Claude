import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'

/**
 * KYC審査API
 *
 * POST /api/admin/kyc/[id]
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // 管理者権限チェック
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '管理者権限が必要です' },
        { status: 403 }
      )
    }

    const userId = params.id
    const body = await req.json()
    const { action, reason } = body

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: '無効なアクションです' },
        { status: 400 }
      )
    }

    // ユーザーを取得
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      )
    }

    if (user.kycStatus !== 'SUBMITTED') {
      return NextResponse.json(
        { error: 'このユーザーは審査対象ではありません' },
        { status: 400 }
      )
    }

    // KYCステータスを更新
    const newStatus = action === 'approve' ? 'VERIFIED' : 'REJECTED'

    await prisma.$transaction(async (tx) => {
      // ユーザーのKYCステータスを更新
      await tx.user.update({
        where: { id: userId },
        data: {
          kycStatus: newStatus,
          kycRejectReason: action === 'reject' ? reason : null,
        },
      })

      // 監査ログを記録
      await tx.auditLog.create({
        data: {
          userId,
          action: `KYC_${action.toUpperCase()}`,
          details: {
            reviewedBy: session.user.id,
            reason: action === 'reject' ? reason : null,
          },
        },
      })
    })

    // TODO: メール通知を送信
    // await sendKycResultEmail(user.email, newStatus, reason)

    return NextResponse.json({
      message: action === 'approve' ? 'KYCを承認しました' : 'KYCを却下しました',
    })
  } catch (error) {
    console.error('KYC review error:', error)
    return NextResponse.json(
      { error: 'KYC審査に失敗しました' },
      { status: 500 }
    )
  }
}
