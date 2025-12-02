import { buildFixMessage, MSG_TYPE, TAG } from '../../utils/fix-utils'
import { config } from '../../config'

/**
 * Market Data Requestメッセージ (35=V) を作成
 *
 * GBP/JPYの価格購読を開始
 */
export function createMarketDataRequestMessage(seqNum: number, requestId: string): string {
  const fields: Array<[number, string | number]> = [
    [TAG.MD_REQ_ID, requestId],
    [TAG.SUBSCRIPTION_REQUEST_TYPE, 1], // 1 = Subscribe
    [TAG.MARKET_DEPTH, 0], // 0 = Full Book
    [TAG.MD_UPDATE_TYPE, 1], // 1 = Incremental Refresh
    [TAG.NO_RELATED_SYM, 1], // 1銘柄
    [TAG.SYMBOL, 'GBP/JPY'], // シンボル
    [TAG.NO_MD_ENTRY_TYPES, 2], // 2タイプ（Bid/Ask）
    [TAG.MD_ENTRY_TYPE, 0], // 0 = Bid
    [TAG.MD_ENTRY_TYPE, 1], // 1 = Offer (Ask)
  ]

  return buildFixMessage(
    MSG_TYPE.MARKET_DATA_REQUEST,
    config.fix.senderCompId,
    config.fix.targetCompId,
    seqNum,
    fields
  )
}

/**
 * Market Data購読解除メッセージを作成
 */
export function createMarketDataUnsubscribeMessage(seqNum: number, requestId: string): string {
  const fields: Array<[number, string | number]> = [
    [TAG.MD_REQ_ID, requestId],
    [TAG.SUBSCRIPTION_REQUEST_TYPE, 2], // 2 = Unsubscribe
    [TAG.NO_RELATED_SYM, 1],
    [TAG.SYMBOL, 'GBP/JPY'],
  ]

  return buildFixMessage(
    MSG_TYPE.MARKET_DATA_REQUEST,
    config.fix.senderCompId,
    config.fix.targetCompId,
    seqNum,
    fields
  )
}
