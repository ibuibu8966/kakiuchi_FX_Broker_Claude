import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { closePosition, updateStopLossTakeProfit } from '@/lib/services/order'
import { bigIntToAmount } from '@/lib/utils/bigint'

/**
 * ポジション決済API
 *
 * DELETE /api/positions/[id]
 */
export async function DELETE(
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

    const accountId = session.user.accountId
    if (!accountId) {
      return NextResponse.json(
        { error: '取引口座が見つかりません' },
        { status: 400 }
      )
    }

    const positionId = params.id

    // ポジションを決済
    const result = await closePosition({
      positionId,
      accountId,
    })

    return NextResponse.json({
      message: 'ポジションを決済しました',
      pnl: bigIntToAmount(result.pnl),
    })
  } catch (error) {
    console.error('Close position error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ポジション決済に失敗しました' },
      { status: 500 }
    )
  }
}

/**
 * ポジション更新API（SL/TP変更）
 *
 * PATCH /api/positions/[id]
 */
export async function PATCH(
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

    const accountId = session.user.accountId
    if (!accountId) {
      return NextResponse.json(
        { error: '取引口座が見つかりません' },
        { status: 400 }
      )
    }

    const positionId = params.id
    const body = await req.json()

    const { stopLoss, takeProfit } = body

    // SL/TPを更新
    await updateStopLossTakeProfit({
      positionId,
      accountId,
      stopLoss,
      takeProfit,
    })

    return NextResponse.json({
      message: 'ポジションを更新しました',
    })
  } catch (error) {
    console.error('Update position error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ポジション更新に失敗しました' },
      { status: 500 }
    )
  }
}
