'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  ClipboardList,
  History,
  User,
  Shield,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  LogOut,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'

const navigation = [
  { name: 'ダッシュボード', href: '/dashboard', icon: LayoutDashboard },
  { name: '取引', href: '/trade', icon: TrendingUp },
  { name: 'ポジション', href: '/positions', icon: Briefcase },
  { name: '注文', href: '/orders', icon: ClipboardList },
  { name: '取引履歴', href: '/history', icon: History },
]

const accountNavigation = [
  { name: 'アカウント', href: '/account', icon: User },
  { name: 'KYC認証', href: '/kyc', icon: Shield },
  { name: '入金', href: '/deposit', icon: ArrowDownToLine },
  { name: '出金', href: '/withdraw', icon: ArrowUpFromLine },
  { name: 'アラート', href: '/alerts', icon: Bell },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()

  const isAdmin = session?.user?.role === 'ADMIN'

  return (
    <div className="flex flex-col h-full w-64 bg-gray-900 border-r border-gray-800">
      {/* ロゴ */}
      <div className="flex items-center h-16 px-6 border-b border-gray-800">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold">Kakiuchi FX</span>
        </Link>
      </div>

      {/* ナビゲーション */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        <div className="mb-4">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            取引
          </p>
        </div>
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          )
        })}

        <div className="pt-6 mb-4">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            アカウント
          </p>
        </div>
        {accountNavigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          )
        })}

        {/* 管理者メニュー */}
        {isAdmin && (
          <>
            <div className="pt-6 mb-4">
              <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                管理者
              </p>
            </div>
            <Link
              href="/admin"
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                pathname.startsWith('/admin')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <Settings className="w-5 h-5" />
              管理画面
            </Link>
          </>
        )}
      </nav>

      {/* ユーザー情報 */}
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-gray-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {session?.user?.name || 'ユーザー'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {session?.user?.accountNumber || ''}
            </p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          ログアウト
        </button>
      </div>
    </div>
  )
}
