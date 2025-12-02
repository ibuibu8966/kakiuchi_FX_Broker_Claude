import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'

/**
 * システム設定更新API
 *
 * PUT /api/admin/settings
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

    // 管理者権限チェック
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '管理者権限が必要です' },
        { status: 403 }
      )
    }

    const body = await req.json()
    const {
      spreadMarkup,
      commission,
      maxLeverage,
      minLotSize,
      maxLotSize,
      tradingEnabled,
      maintenanceMode,
    } = body

    // バリデーション
    if (spreadMarkup < 0 || spreadMarkup > 100) {
      return NextResponse.json(
        { error: 'スプレッドマークアップは0〜100の範囲で設定してください' },
        { status: 400 }
      )
    }

    if (commission < 0 || commission > 10000) {
      return NextResponse.json(
        { error: '手数料は0〜10000の範囲で設定してください' },
        { status: 400 }
      )
    }

    if (maxLeverage < 1 || maxLeverage > 1000) {
      return NextResponse.json(
        { error: '最大レバレッジは1〜1000の範囲で設定してください' },
        { status: 400 }
      )
    }

    if (minLotSize < 1 || minLotSize > maxLotSize) {
      return NextResponse.json(
        { error: '最小ロットサイズが無効です' },
        { status: 400 }
      )
    }

    // 既存の設定を取得
    const existingSettings = await prisma.systemSettings.findFirst()

    if (existingSettings) {
      // 更新
      await prisma.systemSettings.update({
        where: { id: existingSettings.id },
        data: {
          spreadMarkup,
          commission,
          maxLeverage,
          minLotSize,
          maxLotSize,
          tradingEnabled,
          maintenanceMode,
        },
      })
    } else {
      // 新規作成
      await prisma.systemSettings.create({
        data: {
          spreadMarkup,
          commission,
          maxLeverage,
          minLotSize,
          maxLotSize,
          tradingEnabled,
          maintenanceMode,
        },
      })
    }

    // 監査ログを記録
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'SETTINGS_UPDATE',
        details: {
          spreadMarkup,
          commission,
          maxLeverage,
          minLotSize,
          maxLotSize,
          tradingEnabled,
          maintenanceMode,
        },
      },
    })

    return NextResponse.json({
      message: '設定を更新しました',
    })
  } catch (error) {
    console.error('Settings update error:', error)
    return NextResponse.json(
      { error: '設定の更新に失敗しました' },
      { status: 500 }
    )
  }
}
