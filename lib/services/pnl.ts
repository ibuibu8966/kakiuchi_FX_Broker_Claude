/**
 * 損益計算サービス
 *
 * GBP/JPY 専用
 * 1ロット = 10,000 GBP
 */

import { LOT_SIZE, LOT_MULTIPLIER, PRICE_MULTIPLIER } from '@/lib/utils/bigint'

/**
 * 未実現損益を計算
 *
 * @param side ポジションの方向
 * @param quantity ロット数（×1000）
 * @param entryPrice エントリー価格（×10000）
 * @param currentPrice 現在価格（×10000）BUYならBid、SELLならAsk
 * @returns 未実現損益（×100、円）
 *
 * 計算例:
 * - BUY 0.1ロット (quantity: 100)
 * - エントリー: 188.000 (entryPrice: 1880000)
 * - 現在Bid: 188.500 (currentPrice: 1885000)
 * - 価格差: +0.500 (priceDiff: 5000)
 * - PnL: 5000 * 100 * 10000 / (10000 * 1000) = 5000
 * - 結果: +5,000円（×100表記: 500000n）
 */
export function calculateUnrealizedPnl(
  side: 'BUY' | 'SELL',
  quantity: bigint,
  entryPrice: bigint,
  currentPrice: bigint
): bigint {
  const priceDiff = side === 'BUY'
    ? currentPrice - entryPrice
    : entryPrice - currentPrice

  // PnL = 価格差 × ロット数 × ロットサイズ / (10000 × 1000) * 100
  // 簡略化: priceDiff * quantity * LOT_SIZE / (PRICE_MULTIPLIER * LOT_MULTIPLIER / AMOUNT_MULTIPLIER)
  // = priceDiff * quantity * LOT_SIZE / 100000
  const pnl = (priceDiff * quantity * LOT_SIZE) / (PRICE_MULTIPLIER * LOT_MULTIPLIER / 100n)

  return pnl
}

/**
 * 実現損益を計算（ポジション決済時）
 *
 * @param side ポジションの方向
 * @param quantity ロット数（×1000）
 * @param entryPrice エントリー価格（×10000）
 * @param closePrice 決済価格（×10000）
 * @param commission 手数料（×100）
 * @returns 実現損益（×100、円）
 */
export function calculateRealizedPnl(
  side: 'BUY' | 'SELL',
  quantity: bigint,
  entryPrice: bigint,
  closePrice: bigint,
  commission: bigint = 0n
): bigint {
  const grossPnl = calculateUnrealizedPnl(side, quantity, entryPrice, closePrice)
  return grossPnl - commission
}

/**
 * pips損益を計算
 *
 * @param side ポジションの方向
 * @param entryPrice エントリー価格（×10000）
 * @param currentPrice 現在価格（×10000）
 * @returns 損益（pips）
 *
 * GBP/JPYの場合:
 * - 1 pip = 0.01 = 100 (×10000表記)
 */
export function calculatePnlPips(
  side: 'BUY' | 'SELL',
  entryPrice: bigint,
  currentPrice: bigint
): number {
  const priceDiffBigInt = side === 'BUY'
    ? currentPrice - entryPrice
    : entryPrice - currentPrice

  // ×10000表記で100 = 1pip
  return Number(priceDiffBigInt) / 100
}

/**
 * 複数ポジションの未実現損益合計を計算
 */
export function calculateTotalUnrealizedPnl(
  positions: Array<{
    side: 'BUY' | 'SELL'
    quantity: bigint
    entryPrice: bigint
  }>,
  currentBid: bigint,
  currentAsk: bigint
): bigint {
  let totalPnl = 0n

  for (const position of positions) {
    // BUYポジションはBidで決済、SELLポジションはAskで決済
    const closePrice = position.side === 'BUY' ? currentBid : currentAsk
    const pnl = calculateUnrealizedPnl(
      position.side,
      position.quantity,
      position.entryPrice,
      closePrice
    )
    totalPnl += pnl
  }

  return totalPnl
}

/**
 * 手数料を計算
 *
 * @param quantity ロット数（×1000）
 * @param commissionPerLot 1ロットあたりの手数料（×100）
 * @returns 手数料合計（×100）
 */
export function calculateCommission(
  quantity: bigint,
  commissionPerLot: bigint
): bigint {
  // quantity/1000 * commissionPerLot
  return (quantity * commissionPerLot) / LOT_MULTIPLIER
}

/**
 * ロスカット価格を計算
 *
 * @param side ポジションの方向
 * @param entryPrice エントリー価格（×10000）
 * @param margin 必要証拠金（×100）
 * @param balance 口座残高（×100）
 * @param quantity ロット数（×1000）
 * @param liquidationLevel ロスカット水準（%）
 * @returns ロスカット発動価格（×10000）
 */
export function calculateLiquidationPrice(
  side: 'BUY' | 'SELL',
  entryPrice: bigint,
  margin: bigint,
  balance: bigint,
  quantity: bigint,
  liquidationLevel: number = 20
): bigint {
  // ロスカット時の有効証拠金 = 使用証拠金 × ロスカット水準%
  const liquidationEquity = (margin * BigInt(liquidationLevel)) / 100n

  // 許容損失 = 残高 - ロスカット時有効証拠金
  const allowableLoss = balance - liquidationEquity

  // 価格変動（×10000表記）= 許容損失 / (ロット数 × ロットサイズ / 1000) * 10000
  // = allowableLoss * 10000 * 1000 / (quantity * LOT_SIZE)
  const priceDiff = (allowableLoss * PRICE_MULTIPLIER * LOT_MULTIPLIER) /
    (quantity * LOT_SIZE * 100n) // 100nはAMOUNT_MULTIPLIERの補正

  if (side === 'BUY') {
    // BUYポジションは価格が下がるとロスカット
    return entryPrice - priceDiff
  } else {
    // SELLポジションは価格が上がるとロスカット
    return entryPrice + priceDiff
  }
}
