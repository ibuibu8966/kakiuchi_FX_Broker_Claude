'use client'

import { useSession } from 'next-auth/react'
import { Bell, Menu } from 'lucide-react'
import { formatKycStatus } from '@/lib/utils/format'

interface HeaderProps {
  onMenuClick?: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { data: session } = useSession()
  const kycStatus = session?.user?.kycStatus || 'PENDING'
  const { label, className } = formatKycStatus(kycStatus)

  return (
    <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6">
      {/* 左側 */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold">GBP/JPY</h1>
      </div>

      {/* 右側 */}
      <div className="flex items-center gap-4">
        {/* KYCステータス */}
        {kycStatus !== 'VERIFIED' && (
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${className} bg-opacity-20`}>
            KYC: {label}
          </div>
        )}

        {/* 通知ベル */}
        <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg relative">
          <Bell className="w-5 h-5" />
          {/* 通知バッジ（未読があれば表示） */}
          {/* <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" /> */}
        </button>
      </div>
    </header>
  )
}
