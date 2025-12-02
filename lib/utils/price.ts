/**
 * 価格計算ユーティリティ
 *
 * スプレッド適用とBブック価格計算
 */

import { PRICE_MULTIPLIER, SPREAD_MULTIPLIER } from './bigint'

/**
 * スプレッドを適用した価格を計算
 *
 * @param rawBid FIXから取得した生のBid（×10000）
 * @param rawAsk FIXから取得した生のAsk（×10000）
 * @param spreadMarkup 管理者設定のスプレッド（0.1pips単位、例: 5 = 0.5pips）
 * @returns スプレッド適用後のBid/Ask
 *
 * 計算例:
 * - 生Bid: 188.123 (1881230)
 * - 生Ask: 188.126 (1881260)
 * - spreadMarkup: 5 (0.5pips)
 * - 1pip = 0.01 = 100 (×10000表記)
 * - 0.5pips = 50 (×10000表記)
 * - 結果: Bid = 1881180, Ask = 1881310
 */
export function applySpread(
  rawBid: bigint,
  rawAsk: bigint,
  spreadMarkup: number
): { bid: bigint; ask: bigint } {
  // spreadMarkup は 0.1pips 単位で保存
  // 1pip = 0.01円 = 100 (×10000表記)
  // 0.1pip = 0.001円 = 10 (×10000表記)
  const spreadAdjustment = BigInt(spreadMarkup) * 10n

  return {
    bid: rawBid - spreadAdjustment,  // Bidを下げる
    ask: rawAsk + spreadAdjustment,  // Askを上げる
  }
}

/**
 * Bid/Ask から中間価格を計算
 */
export function calculateMidPrice(bid: bigint, ask: bigint): bigint {
  return (bid + ask) / 2n
}

/**
 * スプレッドをpipsで計算
 */
export function calculateSpreadPips(bid: bigint, ask: bigint): number {
  const spreadInPrice = Number(ask - bid)
  // 1pip = 0.01 = 100 (×10000表記)
  return spreadInPrice / 100
}

/**
 * 約定価格を決定
 * Bブックなので、最新の配信価格で即時約定
 *
 * @param side 売買方向
 * @param bid 現在のBid価格
 * @param ask 現在のAsk価格
 * @returns 約定価格
 */
export function getExecutionPrice(
  side: 'BUY' | 'SELL',
  bid: bigint,
  ask: bigint
): bigint {
  // BUY → Ask価格で約定（高い方）
  // SELL → Bid価格で約定（安い方）
  return side === 'BUY' ? ask : bid
}

/**
 * 決済価格を決定
 *
 * @param side ポジションの方向（決済は逆方向）
 * @param bid 現在のBid価格
 * @param ask 現在のAsk価格
 * @returns 決済価格
 */
export function getClosePrice(
  side: 'BUY' | 'SELL',
  bid: bigint,
  ask: bigint
): bigint {
  // BUYポジション → Bid価格で決済（売却）
  // SELLポジション → Ask価格で決済（買戻し）
  return side === 'BUY' ? bid : ask
}

/**
 * 価格が有効範囲内かチェック
 * 明らかに異常な価格を検出
 */
export function isValidPrice(price: bigint): boolean {
  // GBP/JPY の妥当な範囲: 100-300
  // ×10000 表記: 1,000,000 - 3,000,000
  const minPrice = 1000000n
  const maxPrice = 3000000n
  return price >= minPrice && price <= maxPrice
}

/**
 * 価格が古くないかチェック
 *
 * @param timestamp 価格の更新時刻
 * @param maxAgeMs 最大許容経過時間（ミリ秒）
 */
export function isPriceStale(timestamp: number, maxAgeMs: number = 5000): boolean {
  return Date.now() - timestamp > maxAgeMs
}
