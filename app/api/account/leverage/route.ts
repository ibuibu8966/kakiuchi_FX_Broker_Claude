import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { calculateRequiredMargin } from '@/lib/services/margin'
import { bigIntToPrice } from '@/lib/utils/bigint'

const VALID_LEVERAGE = [25, 50, 100, 200, 500]

/**
 * レバレッジ変更API
 *
 * PUT /api/account/leverage
 */
export async function PUT(req: NextRequest) {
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
    const { leverage } = body

    if (!VALID_LEVERAGE.includes(leverage)) {
      return NextResponse.json(
        { error: '無効なレバレッジ値です' },
        { status: 400 }
      )
    }

    // システム設定の最大レバレッジをチェック
    const settings = await prisma.systemSettings.findFirst()
    if (settings && leverage > settings.maxLeverage) {
      return NextResponse.json(
        { error: `最大レバレッジは${settings.maxLeverage}倍です` },
        { status: 400 }
      )
    }

    // 口座とポジションを取得
    const account = await prisma.account.findUnique({
      where: { id: accountId },
      include: {
        positions: {
          where: { status: 'OPEN' },
        },
      },
    })

    if (!account) {
      return NextResponse.json(
        { error: '口座が見つかりません' },
        { status: 404 }
      )
    }

    // ポジションがある場合、新しいレバレッジでの証拠金維持率をシミュレート
    if (account.positions.length > 0) {
      // 最新の価格を取得（簡易的に最後のポジションの価格を使用）
      // 実際の運用ではリアルタイム価格を使用すべき
      const priceData = await prisma.priceData.findFirst({
        orderBy: { timestamp: 'desc' },
      })

      let newUsedMargin = 0n
      for (const position of account.positions) {
        const price = priceData ? priceData.bid : position.entryPrice
        const margin = calculateRequiredMargin(
          position.quantity,
          price,
          leverage
        )
        newUsedMargin += margin
      }

      // 新しい証拠金維持率を計算
      if (newUsedMargin > 0n) {
        const marginLevel = Number((account.equity * 100n) / newUsedMargin)
        if (marginLevel < 100) {
          return NextResponse.json(
            { error: 'この設定では証拠金維持率が100%を下回るため変更できません' },
            { status: 400 }
          )
        }
      }
    }

    // レバレッジを更新
    await prisma.account.update({
      where: { id: accountId },
      data: { leverage },
    })

    // 監査ログを記録
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'LEVERAGE_CHANGE',
        details: {
          oldLeverage: account.leverage,
          newLeverage: leverage,
        },
      },
    })

    return NextResponse.json({
      message: 'レバレッジを変更しました',
      leverage,
    })
  } catch (error) {
    console.error('Leverage change error:', error)
    return NextResponse.json(
      { error: 'レバレッジの変更に失敗しました' },
      { status: 500 }
    )
  }
}
