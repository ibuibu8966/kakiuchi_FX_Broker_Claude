import { NextRequest, NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import prisma from '@/lib/prisma'
import { registerSchema } from '@/lib/utils/validation'

/**
 * ユーザー登録API
 *
 * POST /api/auth/register
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // バリデーション
    const validationResult = registerSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      )
    }

    const { email, password, name, phone } = validationResult.data

    // メールアドレスの重複チェック
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'このメールアドレスは既に登録されています' },
        { status: 400 }
      )
    }

    // パスワードをハッシュ化
    const passwordHash = await hash(password, 12)

    // 口座番号を生成（KFX-ランダム6桁）
    const accountNumber = `KFX-${Math.floor(100000 + Math.random() * 900000)}`

    // ユーザーと口座を作成（トランザクション）
    const user = await prisma.$transaction(async (tx) => {
      // ユーザーを作成
      const newUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          name,
          phone: phone || null,
        },
      })

      // 口座を作成
      await tx.account.create({
        data: {
          userId: newUser.id,
          accountNumber,
          balance: 0n,
          equity: 0n,
          usedMargin: 0n,
          freeMargin: 0n,
          leverage: 100, // デフォルトレバレッジ
        },
      })

      // 監査ログを記録
      await tx.auditLog.create({
        data: {
          userId: newUser.id,
          action: 'USER_REGISTERED',
          entityType: 'User',
          entityId: newUser.id,
          newValue: {
            email: newUser.email,
            name: newUser.name,
            accountNumber,
          },
        },
      })

      return newUser
    })

    return NextResponse.json(
      {
        message: '登録が完了しました',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: '登録に失敗しました。もう一度お試しください。' },
      { status: 500 }
    )
  }
}
