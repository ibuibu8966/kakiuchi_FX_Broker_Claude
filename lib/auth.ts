import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import prisma from '@/lib/prisma'

/**
 * NextAuth.js 設定
 *
 * メール/パスワード認証（Credentials Provider）
 * JWT セッション戦略
 */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('メールアドレスとパスワードを入力してください')
        }

        // ユーザーを検索
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: {
            accounts: {
              select: {
                id: true,
                accountNumber: true,
                leverage: true,
              },
            },
          },
        })

        if (!user) {
          throw new Error('メールアドレスまたはパスワードが正しくありません')
        }

        // アカウントが無効化されている場合
        if (!user.isActive) {
          throw new Error('このアカウントは無効化されています')
        }

        // パスワードを検証
        const isPasswordValid = await compare(credentials.password, user.passwordHash)
        if (!isPasswordValid) {
          throw new Error('メールアドレスまたはパスワードが正しくありません')
        }

        // 最終ログイン日時を更新
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          kycStatus: user.kycStatus,
          accountId: user.accounts[0]?.id || null,
          accountNumber: user.accounts[0]?.accountNumber || null,
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      // 初回ログイン時にユーザー情報をトークンに追加
      if (user) {
        token.id = user.id
        token.role = user.role
        token.kycStatus = user.kycStatus
        token.accountId = user.accountId
        token.accountNumber = user.accountNumber
      }
      return token
    },

    async session({ session, token }) {
      // セッションにユーザー情報を追加
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.kycStatus = token.kycStatus as string
        session.user.accountId = token.accountId as string | null
        session.user.accountNumber = token.accountNumber as string | null
      }
      return session
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24時間
  },

  jwt: {
    maxAge: 24 * 60 * 60, // 24時間
  },

  secret: process.env.NEXTAUTH_SECRET,
}

// 型定義の拡張
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      kycStatus: string
      accountId: string | null
      accountNumber: string | null
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: string
    kycStatus: string
    accountId: string | null
    accountNumber: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: string
    kycStatus: string
    accountId: string | null
    accountNumber: string | null
  }
}
