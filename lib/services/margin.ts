/**
 * 証拠金計算サービス
 *
 * GBP/JPY 専用
 * 1ロット = 10,000 GBP
 */

import { LOT_SIZE, LOT_MULTIPLIER, AMOUNT_MULTIPLIER } from '@/lib/utils/bigint'

/**
 * 必要証拠金を計算
 *
 * 計算式: 必要証拠金 = (ロット数 × ロットサイズ × 価格) / レバレッジ
 *
 * @param lotsBigInt ロット数（×1000）
 * @param priceBigInt 価格（×10000）
 * @param leverage レバレッジ（25, 50, 100, 200, 500）
 * @returns 必要証拠金（×100、円）
 *
 * 計算例:
 * - 0.1ロット = 100（×1000表記）
 * - 価格 188.000 = 1880000（×10000表記）
 * - レバレッジ 100
 * - 計算: (100 * 10000 * 1880000) / (1000 * 100 * 10000) = 18800
 * - 結果: 18,800円（188.00円 × 100 = 18800n ×100表記）
 */
export function calculateRequiredMargin(
  lotsBigInt: bigint,
  priceBigInt: bigint,
  leverage: number
): bigint {
  // 必要証拠金 = (lots/1000 × 10000 × price/10000) / leverage
  // BigInt計算: lots * LOT_SIZE * price / (LOT_MULTIPLIER * leverage * PRICE_MULTIPLIER) * AMOUNT_MULTIPLIER
  // 簡略化: lots * LOT_SIZE * price / (LOT_MULTIPLIER * leverage * 100)

  const margin = (lotsBigInt * LOT_SIZE * priceBigInt) /
    (LOT_MULTIPLIER * BigInt(leverage) * 100n)

  return margin // ×100された金額（円）
}

/**
 * 証拠金維持率を計算
 *
 * 計算式: 維持率 = (有効証拠金 / 使用中証拠金) × 100
 *
 * @param equity 有効証拠金（×100）
 * @param usedMargin 使用中証拠金（×100）
 * @returns 維持率（%）、証拠金なしの場合はInfinity
 */
export function calculateMarginLevel(
  equity: bigint,
  usedMargin: bigint
): number {
  if (usedMargin === 0n) {
    return Infinity
  }
  return (Number(equity) / Number(usedMargin)) * 100
}

/**
 * 余剰証拠金を計算
 *
 * 計算式: 余剰証拠金 = 有効証拠金 - 使用中証拠金
 *
 * @param equity 有効証拠金（×100）
 * @param usedMargin 使用中証拠金（×100）
 * @returns 余剰証拠金（×100）
 */
export function calculateFreeMargin(
  equity: bigint,
  usedMargin: bigint
): bigint {
  return equity - usedMargin
}

/**
 * 有効証拠金を計算
 *
 * 計算式: 有効証拠金 = 口座残高 + 未実現損益
 *
 * @param balance 口座残高（×100）
 * @param unrealizedPnl 未実現損益合計（×100）
 * @returns 有効証拠金（×100）
 */
export function calculateEquity(
  balance: bigint,
  unrealizedPnl: bigint
): bigint {
  return balance + unrealizedPnl
}

/**
 * ロスカット判定
 *
 * @param marginLevel 現在の証拠金維持率（%）
 * @param liquidationLevel ロスカット水準（%、デフォルト20%）
 * @returns ロスカットすべきかどうか
 */
export function shouldLiquidate(
  marginLevel: number,
  liquidationLevel: number = 20
): boolean {
  return isFinite(marginLevel) && marginLevel <= liquidationLevel
}

/**
 * 新規注文が可能かチェック
 *
 * @param requiredMargin 新規注文に必要な証拠金（×100）
 * @param freeMargin 余剰証拠金（×100）
 * @returns 注文可能かどうか
 */
export function canOpenPosition(
  requiredMargin: bigint,
  freeMargin: bigint
): boolean {
  return freeMargin >= requiredMargin
}

/**
 * 最大発注可能ロット数を計算
 *
 * @param freeMargin 余剰証拠金（×100）
 * @param price 現在価格（×10000）
 * @param leverage レバレッジ
 * @param maxLots 最大ロット制限（×1000、デフォルト100ロット）
 * @returns 最大ロット数（×1000）
 */
export function calculateMaxLots(
  freeMargin: bigint,
  price: bigint,
  leverage: number,
  maxLots: bigint = 100000n
): bigint {
  // 逆算: lots = freeMargin * LOT_MULTIPLIER * leverage * 100 / (LOT_SIZE * price)
  const calculatedMax = (freeMargin * LOT_MULTIPLIER * BigInt(leverage) * 100n) /
    (LOT_SIZE * price)

  // 最大ロット制限と比較
  return calculatedMax < maxLots ? calculatedMax : maxLots
}

/**
 * 口座情報を一括更新
 *
 * @param balance 口座残高（×100）
 * @param positions オープンポジションの配列
 * @param currentBid 現在のBid価格（×10000）
 * @param currentAsk 現在のAsk価格（×10000）
 * @returns 更新された口座情報
 */
export function calculateAccountMetrics(
  balance: bigint,
  positions: Array<{
    side: 'BUY' | 'SELL'
    quantity: bigint
    entryPrice: bigint
    margin: bigint
  }>,
  currentBid: bigint,
  currentAsk: bigint
): {
  equity: bigint
  usedMargin: bigint
  freeMargin: bigint
  marginLevel: number
  unrealizedPnl: bigint
} {
  // 使用中証拠金を合計
  let usedMargin = 0n
  let unrealizedPnl = 0n

  for (const position of positions) {
    usedMargin += position.margin

    // 未実現損益を計算
    const closePrice = position.side === 'BUY' ? currentBid : currentAsk
    const priceDiff = position.side === 'BUY'
      ? closePrice - position.entryPrice
      : position.entryPrice - closePrice

    const pnl = (priceDiff * position.quantity * LOT_SIZE) / (10000n * 1000n)
    unrealizedPnl += pnl
  }

  const equity = calculateEquity(balance, unrealizedPnl)
  const freeMargin = calculateFreeMargin(equity, usedMargin)
  const marginLevel = calculateMarginLevel(equity, usedMargin)

  return {
    equity,
    usedMargin,
    freeMargin,
    marginLevel,
    unrealizedPnl,
  }
}
