import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const { pathname } = req.nextUrl

    // 管理者ルートへのアクセスチェック
    if (pathname.startsWith('/admin')) {
      if (token?.role !== 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    // KYC未完了ユーザーの取引機能制限
    if (pathname.startsWith('/trade') || pathname.startsWith('/api/orders')) {
      if (token?.kycStatus !== 'VERIFIED') {
        if (pathname.startsWith('/api/')) {
          return NextResponse.json(
            { error: 'KYC認証が必要です' },
            { status: 403 }
          )
        }
        return NextResponse.redirect(new URL('/kyc', req.url))
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl

        // 公開ページは認証不要
        if (
          pathname === '/' ||
          pathname.startsWith('/login') ||
          pathname.startsWith('/register') ||
          pathname.startsWith('/api/auth')
        ) {
          return true
        }

        // それ以外は認証必須
        return !!token
      },
    },
  }
)

export const config = {
  matcher: [
    // 保護するルート
    '/dashboard/:path*',
    '/trade/:path*',
    '/positions/:path*',
    '/orders/:path*',
    '/history/:path*',
    '/account/:path*',
    '/kyc/:path*',
    '/deposit/:path*',
    '/withdraw/:path*',
    '/alerts/:path*',
    '/admin/:path*',
    // API ルート（認証関連以外）
    '/api/orders/:path*',
    '/api/positions/:path*',
    '/api/account/:path*',
    '/api/kyc/:path*',
    '/api/transactions/:path*',
    '/api/alerts/:path*',
    '/api/admin/:path*',
  ],
}
