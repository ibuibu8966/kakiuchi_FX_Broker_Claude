/**
 * フォーマットユーティリティ
 */

import { bigIntToAmount, bigIntToPrice, bigIntToLot } from './bigint'

/**
 * 日時を日本語フォーマットで表示
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d)
}

/**
 * 日付のみを日本語フォーマットで表示
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

/**
 * 時刻のみを表示
 */
export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d)
}

/**
 * 損益をフォーマット（色クラス付き）
 */
export function formatPnL(pnlBigInt: bigint): { value: string; className: string } {
  const pnl = bigIntToAmount(pnlBigInt)
  const formatted = new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    signDisplay: 'always',
  }).format(pnl)

  return {
    value: formatted,
    className: pnl > 0 ? 'text-profit' : pnl < 0 ? 'text-loss' : 'text-gray-400',
  }
}

/**
 * 証拠金維持率をフォーマット
 */
export function formatMarginLevel(level: number | null): { value: string; className: string } {
  if (level === null || !isFinite(level)) {
    return { value: '--%', className: 'text-gray-400' }
  }

  const formatted = level.toFixed(2) + '%'
  let className = 'text-profit'

  if (level <= 20) {
    className = 'text-loss'
  } else if (level <= 50) {
    className = 'text-yellow-500'
  } else if (level <= 100) {
    className = 'text-orange-500'
  }

  return { value: formatted, className }
}

/**
 * 口座番号をフォーマット（表示用）
 * 例: KFX-123456
 */
export function formatAccountNumber(accountNumber: string): string {
  return accountNumber
}

/**
 * レバレッジを表示用にフォーマット
 */
export function formatLeverage(leverage: number): string {
  return leverage + '倍'
}

/**
 * 売買方向を日本語で表示
 */
export function formatSide(side: 'BUY' | 'SELL'): string {
  return side === 'BUY' ? '買い' : '売り'
}

/**
 * 注文タイプを日本語で表示
 */
export function formatOrderType(orderType: 'MARKET' | 'LIMIT' | 'STOP'): string {
  const types = {
    MARKET: '成行',
    LIMIT: '指値',
    STOP: '逆指値',
  }
  return types[orderType]
}

/**
 * 注文ステータスを日本語で表示
 */
export function formatOrderStatus(status: string): { label: string; className: string } {
  const statusMap: Record<string, { label: string; className: string }> = {
    PENDING: { label: '待機中', className: 'text-yellow-500' },
    FILLED: { label: '約定', className: 'text-profit' },
    CANCELLED: { label: 'キャンセル', className: 'text-gray-500' },
    REJECTED: { label: '拒否', className: 'text-loss' },
    EXPIRED: { label: '期限切れ', className: 'text-gray-500' },
  }
  return statusMap[status] || { label: status, className: 'text-gray-400' }
}

/**
 * ポジションステータスを日本語で表示
 */
export function formatPositionStatus(status: string): { label: string; className: string } {
  const statusMap: Record<string, { label: string; className: string }> = {
    OPEN: { label: '保有中', className: 'text-blue-500' },
    CLOSED: { label: '決済済み', className: 'text-gray-500' },
    LIQUIDATED: { label: 'ロスカット', className: 'text-loss' },
  }
  return statusMap[status] || { label: status, className: 'text-gray-400' }
}

/**
 * KYCステータスを日本語で表示
 */
export function formatKycStatus(status: string): { label: string; className: string } {
  const statusMap: Record<string, { label: string; className: string }> = {
    PENDING: { label: '未提出', className: 'text-yellow-500' },
    SUBMITTED: { label: '審査中', className: 'text-blue-500' },
    VERIFIED: { label: '承認済み', className: 'text-profit' },
    REJECTED: { label: '却下', className: 'text-loss' },
  }
  return statusMap[status] || { label: status, className: 'text-gray-400' }
}

/**
 * 入出金ステータスを日本語で表示
 */
export function formatTransactionStatus(status: string): { label: string; className: string } {
  const statusMap: Record<string, { label: string; className: string }> = {
    PENDING: { label: '申請中', className: 'text-yellow-500' },
    APPROVED: { label: '承認済み', className: 'text-blue-500' },
    COMPLETED: { label: '完了', className: 'text-profit' },
    REJECTED: { label: '却下', className: 'text-loss' },
    CANCELLED: { label: 'キャンセル', className: 'text-gray-500' },
  }
  return statusMap[status] || { label: status, className: 'text-gray-400' }
}

/**
 * 入出金タイプを日本語で表示
 */
export function formatTransactionType(type: 'DEPOSIT' | 'WITHDRAWAL'): string {
  return type === 'DEPOSIT' ? '入金' : '出金'
}
