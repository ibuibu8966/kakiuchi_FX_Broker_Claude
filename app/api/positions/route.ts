import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { PositionStatus } from '@prisma/client'
import { bigIntToPrice, bigIntToAmount, bigIntToLot } from '@/lib/utils/bigint'
import { getCurrentPrice } from '@/lib/services/order'
import { calculateUnrealizedPnl } from '@/lib/services/pnl'

/**
 * ポジション一覧取得API
 *
 * GET /api/positions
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

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') || 'OPEN'

    const positions = await prisma.position.findMany({
      where: {
        accountId,
        status: status as PositionStatus,
      },
      orderBy: { openedAt: 'desc' },
    })

    // 現在価格を取得
    const currentPrice = getCurrentPrice()

    // ポジションデータをフォーマット
    const formattedPositions = positions.map((position) => {
      let unrealizedPnl = 0
      let currentPriceValue = null

      if (currentPrice && position.status === PositionStatus.OPEN) {
        const closePrice = position.side === 'BUY' ? currentPrice.bid : currentPrice.ask
        const pnlBigInt = calculateUnrealizedPnl(
          position.side,
          position.quantity,
          position.entryPrice,
          closePrice
        )
        unrealizedPnl = bigIntToAmount(pnlBigInt)
        currentPriceValue = bigIntToPrice(closePrice)
      }

      return {
        id: position.id,
        symbol: position.symbol,
        side: position.side,
        quantity: bigIntToLot(position.quantity),
        entryPrice: bigIntToPrice(position.entryPrice),
        currentPrice: currentPriceValue,
        stopLoss: position.stopLoss ? bigIntToPrice(position.stopLoss) : null,
        takeProfit: position.takeProfit ? bigIntToPrice(position.takeProfit) : null,
        margin: bigIntToAmount(position.margin),
        unrealizedPnl,
        realizedPnl: position.realizedPnl ? bigIntToAmount(position.realizedPnl) : null,
        status: position.status,
        openedAt: position.openedAt,
        closedAt: position.closedAt,
      }
    })

    return NextResponse.json(formattedPositions)
  } catch (error) {
    console.error('Get positions error:', error)
    return NextResponse.json(
      { error: 'ポジション一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}
