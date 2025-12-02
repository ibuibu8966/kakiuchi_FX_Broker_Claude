import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { amountToBigInt, bigIntToAmount } from '@/lib/utils/bigint'

/**
 * 入出金申請API
 *
 * POST /api/transactions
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

    const accountId = session.user.accountId
    if (!accountId) {
      return NextResponse.json(
        { error: '取引口座が見つかりません' },
        { status: 400 }
      )
    }

    const body = await req.json()
    const { type, amount, bankInfo } = body

    if (!['DEPOSIT', 'WITHDRAWAL'].includes(type)) {
      return NextResponse.json(
        { error: '無効な取引タイプです' },
        { status: 400 }
      )
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: '有効な金額を入力してください' },
        { status: 400 }
      )
    }

    if (amount < 1000) {
      return NextResponse.json(
        { error: '最小金額は1,000円です' },
        { status: 400 }
      )
    }

    const amountBigInt = amountToBigInt(amount)

    // 出金の場合、余剰証拠金をチェック
    if (type === 'WITHDRAWAL') {
      const account = await prisma.account.findUnique({
        where: { id: accountId },
      })

      if (!account) {
        return NextResponse.json(
          { error: '口座が見つかりません' },
          { status: 400 }
        )
      }

      if (account.freeMargin < amountBigInt) {
        return NextResponse.json(
          { error: '出金可能額を超えています' },
          { status: 400 }
        )
      }
    }

    // トランザクションを作成
    const transaction = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        accountId,
        type,
        amount: amountBigInt,
        status: 'PENDING',
        details: type === 'WITHDRAWAL' && bankInfo ? { bankInfo } : undefined,
      },
    })

    return NextResponse.json({
      message: '申請を受け付けました',
      transactionId: transaction.id,
    })
  } catch (error) {
    console.error('Transaction error:', error)
    return NextResponse.json(
      { error: '申請に失敗しました' },
      { status: 500 }
    )
  }
}

/**
 * 取引履歴取得API
 *
 * GET /api/transactions
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    })

    return NextResponse.json({
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: bigIntToAmount(t.amount),
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
    })
  } catch (error) {
    console.error('Get transactions error:', error)
    return NextResponse.json(
      { error: '取引履歴の取得に失敗しました' },
      { status: 500 }
    )
  }
}
