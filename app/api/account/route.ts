import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { bigIntToAmount } from '@/lib/utils/bigint'

/**
 * 口座情報取得API
 *
 * GET /api/account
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

    const accountId = session.user.accountId
    if (!accountId) {
      return NextResponse.json(
        { error: '取引口座が見つかりません' },
        { status: 400 }
      )
    }

    const account = await prisma.account.findUnique({
      where: { id: accountId },
    })

    if (!account) {
      return NextResponse.json(
        { error: '口座が見つかりません' },
        { status: 404 }
      )
    }

    // 証拠金維持率を計算
    const usedMargin = bigIntToAmount(account.usedMargin)
    const equity = bigIntToAmount(account.equity)
    const marginLevel = usedMargin > 0 ? (equity / usedMargin) * 100 : null

    return NextResponse.json({
      account: {
        balance: bigIntToAmount(account.balance),
        equity: bigIntToAmount(account.equity),
        usedMargin: usedMargin,
        freeMargin: bigIntToAmount(account.freeMargin),
        marginLevel: marginLevel,
        leverage: account.leverage,
      },
    })
  } catch (error) {
    console.error('Get account error:', error)
    return NextResponse.json(
      { error: '口座情報の取得に失敗しました' },
      { status: 500 }
    )
  }
}
