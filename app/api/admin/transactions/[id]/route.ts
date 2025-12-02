import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'

/**
 * 入出金承認/却下API
 *
 * POST /api/admin/transactions/[id]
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

    const transactionId = params.id
    const body = await req.json()
    const { action } = body

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: '無効なアクションです' },
        { status: 400 }
      )
    }

    // トランザクションを取得
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        user: {
          include: {
            accounts: {
              take: 1,
            },
          },
        },
      },
    })

    if (!transaction) {
      return NextResponse.json(
        { error: '取引が見つかりません' },
        { status: 404 }
      )
    }

    if (transaction.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'この取引は既に処理済みです' },
        { status: 400 }
      )
    }

    const account = transaction.user.accounts[0]
    if (!account) {
      return NextResponse.json(
        { error: 'ユーザーの口座が見つかりません' },
        { status: 400 }
      )
    }

    await prisma.$transaction(async (tx) => {
      if (action === 'approve') {
        // 承認の場合、口座残高を更新
        if (transaction.type === 'DEPOSIT') {
          // 入金: 残高を増加
          await tx.account.update({
            where: { id: account.id },
            data: {
              balance: { increment: transaction.amount },
              equity: { increment: transaction.amount },
              freeMargin: { increment: transaction.amount },
            },
          })
        } else {
          // 出金: 残高を減少
          if (account.freeMargin < transaction.amount) {
            throw new Error('余剰証拠金が不足しています')
          }
          await tx.account.update({
            where: { id: account.id },
            data: {
              balance: { decrement: transaction.amount },
              equity: { decrement: transaction.amount },
              freeMargin: { decrement: transaction.amount },
            },
          })
        }
      }

      // トランザクションステータスを更新
      await tx.transaction.update({
        where: { id: transactionId },
        data: {
          status: action === 'approve' ? 'COMPLETED' : 'REJECTED',
        },
      })

      // 監査ログを記録
      await tx.auditLog.create({
        data: {
          userId: transaction.userId,
          action: `TRANSACTION_${action.toUpperCase()}`,
          details: {
            transactionId,
            type: transaction.type,
            amount: transaction.amount.toString(),
            processedBy: session.user.id,
          },
        },
      })
    })

    return NextResponse.json({
      message: action === 'approve' ? '承認しました' : '却下しました',
    })
  } catch (error) {
    console.error('Transaction processing error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '処理に失敗しました' },
      { status: 500 }
    )
  }
}
