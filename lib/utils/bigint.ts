/**
 * BigInt 変換ユーティリティ
 * 
 * 金融計算での浮動小数点誤差を完全回避するため、
 * すべての価格・金額・数量をBigIntで管理
 * 
 * 乗数:
 * - 価格 (GBP/JPY): ×10,000 (例: 188.1234 → 1881234n)
 * - 金額 (JPY): ×100 (例: 1,234,567.89円 → 123456789n)
 * - ロット数: ×1,000 (例: 0.01ロット → 10n)
 * - スプレッド: ×10 (例: 0.5pips → 5)
 */

// 乗数定数
export const PRICE_MULTIPLIER = 10000n
export const AMOUNT_MULTIPLIER = 100n
export const LOT_MULTIPLIER = 1000n
export const SPREAD_MULTIPLIER = 10n

// ロットサイズ（1ロット = 10,000 GBP）
export const LOT_SIZE = 10000n

// ====================
// 価格変換（×10,000）
// ====================

/**
 * 小数点価格をBigIntに変換
 * @param price 価格（例: 188.1234）
 * @returns BigInt（例: 1881234n）
 */
export function priceToBigInt(price: number): bigint {
  return BigInt(Math.round(price * 10000))
}

/**
 * BigIntを小数点価格に変換
 * @param value BigInt価格
 * @returns 価格（例: 188.1234）
 */
export function bigIntToPrice(value: bigint): number {
  return Number(value) / 10000
}

/**
 * 価格を表示用文字列に変換
 * @param value BigInt価格
 * @param decimals 小数点以下桁数（デフォルト3）
 * @returns フォーマット済み文字列
 */
export function formatPrice(value: bigint, decimals: number = 3): string {
  return bigIntToPrice(value).toFixed(decimals)
}

// ====================
// 金額変換（×100）
// ====================

/**
 * 小数点金額をBigIntに変換
 * @param amount 金額（例: 1234567.89）
 * @returns BigInt（例: 123456789n）
 */
export function amountToBigInt(amount: number): bigint {
  return BigInt(Math.round(amount * 100))
}

/**
 * BigIntを小数点金額に変換
 * @param value BigInt金額
 * @returns 金額（例: 1234567.89）
 */
export function bigIntToAmount(value: bigint): number {
  return Number(value) / 100
}

/**
 * 金額を表示用文字列に変換（円）
 * @param value BigInt金額
 * @param showYen 円記号を表示するか
 * @returns フォーマット済み文字列
 */
export function formatAmount(value: bigint, showYen: boolean = true): string {
  const amount = bigIntToAmount(value)
  const formatted = new Intl.NumberFormat('ja-JP', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
  return showYen ? `¥${formatted}` : formatted
}

// ====================
// ロット変換（×1,000）
// ====================

/**
 * 小数点ロット数をBigIntに変換
 * @param lots ロット数（例: 0.01）
 * @returns BigInt（例: 10n）
 */
export function lotToBigInt(lots: number): bigint {
  return BigInt(Math.round(lots * 1000))
}

/**
 * BigIntを小数点ロット数に変換
 * @param value BigIntロット数
 * @returns ロット数（例: 0.01）
 */
export function bigIntToLot(value: bigint): number {
  return Number(value) / 1000
}

/**
 * ロット数を表示用文字列に変換
 * @param value BigIntロット数
 * @returns フォーマット済み文字列
 */
export function formatLot(value: bigint): string {
  return bigIntToLot(value).toFixed(2)
}

// ====================
// JSON シリアライズ対応
// ====================

/**
 * BigIntを含むオブジェクトをJSON文字列に変換
 * BigIntは文字列として保存
 */
export function serializeBigInt<T>(obj: T): string {
  return JSON.stringify(obj, (_, value) =>
    typeof value === 'bigint' ? value.toString() : value
  )
}

/**
 * JSONからBigIntを含むオブジェクトを復元
 * 特定のキーの値をBigIntに変換
 */
export function deserializeBigInt<T>(
  json: string,
  bigIntKeys: string[]
): T {
  return JSON.parse(json, (key, value) => {
    if (bigIntKeys.includes(key) && typeof value === 'string') {
      return BigInt(value)
    }
    return value
  })
}

// ====================
// バリデーション
// ====================

/**
 * ロット数が有効範囲内かチェック
 * @param lots BigIntロット数
 * @param minLots 最小ロット（デフォルト: 0.01 = 10n）
 * @param maxLots 最大ロット（デフォルト: 100 = 100000n）
 */
export function isValidLotSize(
  lots: bigint,
  minLots: bigint = 10n,
  maxLots: bigint = 100000n
): boolean {
  return lots >= minLots && lots <= maxLots
}

/**
 * 金額が正の値かチェック
 */
export function isPositiveAmount(amount: bigint): boolean {
  return amount > 0n
}

// ====================
// 計算ヘルパー
// ====================

/**
 * BigInt同士の絶対値
 */
export function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value
}

/**
 * BigInt同士の最小値
 */
export function minBigInt(a: bigint, b: bigint): bigint {
  return a < b ? a : b
}

/**
 * BigInt同士の最大値
 */
export function maxBigInt(a: bigint, b: bigint): bigint {
  return a > b ? a : b
}
