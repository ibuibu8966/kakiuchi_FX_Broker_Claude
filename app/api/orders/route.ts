import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { executeMarketOrder } from '@/lib/services/order'
import { orderSchema } from '@/lib/utils/validation'
import { bigIntToPrice, bigIntToAmount } from '@/lib/utils/bigint'

/**
 * 注文作成API
 *
 * POST /api/orders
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

    // KYC確認
    if (session.user.kycStatus !== 'VERIFIED') {
      return NextResponse.json(
        { error: 'KYC認証が完了していません' },
        { status: 403 }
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

    // バリデーション
    const validationResult = orderSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      )
    }

    const { side, orderType, quantity, stopLoss, takeProfit } = validationResult.data

    // 現在は成行注文のみサポート
    if (orderType !== 'MARKET') {
      return NextResponse.json(
        { error: '現在は成行注文のみ対応しています' },
        { status: 400 }
      )
    }

    // 注文を実行
    const result = await executeMarketOrder({
      accountId,
      side,
      lots: quantity,
      stopLoss,
      takeProfit,
    })

    return NextResponse.json({
      message: '注文が約定しました',
      orderId: result.orderId,
      positionId: result.positionId,
      filledPrice: bigIntToPrice(result.filledPrice),
    })
  } catch (error) {
    console.error('Order error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '注文処理に失敗しました' },
      { status: 500 }
    )
  }
}

/**
 * 注文一覧取得API
 *
 * GET /api/orders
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
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const orders = await prisma.order.findMany({
      where: {
        accountId,
        ...(status && { status: status as any }),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    // BigIntを数値に変換
    const formattedOrders = orders.map((order) => ({
      id: order.id,
      symbol: order.symbol,
      side: order.side,
      orderType: order.orderType,
      quantity: Number(order.quantity) / 1000,
      price: order.price ? bigIntToPrice(order.price) : null,
      stopLoss: order.stopLoss ? bigIntToPrice(order.stopLoss) : null,
      takeProfit: order.takeProfit ? bigIntToPrice(order.takeProfit) : null,
      status: order.status,
      filledQuantity: Number(order.filledQuantity) / 1000,
      filledPrice: order.filledPrice ? bigIntToPrice(order.filledPrice) : null,
      createdAt: order.createdAt,
      filledAt: order.filledAt,
    }))

    return NextResponse.json(formattedOrders)
  } catch (error) {
    console.error('Get orders error:', error)
    return NextResponse.json(
      { error: '注文一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}
