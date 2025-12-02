/**
 * FIX 4.4 ユーティリティ
 */

// FIXフィールド区切り文字（SOH = 0x01）
export const SOH = '\x01'

// FIXメッセージタイプ
export const MSG_TYPE = {
  LOGON: 'A',
  LOGOUT: '5',
  HEARTBEAT: '0',
  TEST_REQUEST: '1',
  RESEND_REQUEST: '2',
  REJECT: '3',
  SEQUENCE_RESET: '4',
  MARKET_DATA_REQUEST: 'V',
  MARKET_DATA_SNAPSHOT: 'W',
  MARKET_DATA_INCREMENTAL: 'X',
  MARKET_DATA_REQUEST_REJECT: 'Y',
} as const

// よく使うFIXタグ
export const TAG = {
  BEGIN_STRING: 8,
  BODY_LENGTH: 9,
  MSG_TYPE: 35,
  SENDER_COMP_ID: 49,
  TARGET_COMP_ID: 56,
  MSG_SEQ_NUM: 34,
  SENDING_TIME: 52,
  CHECKSUM: 10,
  ENCRYPT_METHOD: 98,
  HEARTBT_INT: 108,
  RESET_SEQ_NUM_FLAG: 141,
  USERNAME: 553,
  PASSWORD: 554,
  // Market Data
  MD_REQ_ID: 262,
  SUBSCRIPTION_REQUEST_TYPE: 263,
  MARKET_DEPTH: 264,
  MD_UPDATE_TYPE: 265,
  NO_RELATED_SYM: 146,
  SYMBOL: 55,
  NO_MD_ENTRY_TYPES: 267,
  MD_ENTRY_TYPE: 269,
  NO_MD_ENTRIES: 268,
  MD_ENTRY_PX: 270,
  MD_ENTRY_SIZE: 271,
} as const

/**
 * FIXタイムスタンプを生成
 * フォーマット: YYYYMMDD-HH:MM:SS.mmm
 */
export function getFixTimestamp(): string {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  const hours = String(now.getUTCHours()).padStart(2, '0')
  const minutes = String(now.getUTCMinutes()).padStart(2, '0')
  const seconds = String(now.getUTCSeconds()).padStart(2, '0')
  const ms = String(now.getUTCMilliseconds()).padStart(3, '0')

  return `${year}${month}${day}-${hours}:${minutes}:${seconds}.${ms}`
}

/**
 * FIXチェックサムを計算
 */
export function calculateChecksum(message: string): string {
  let sum = 0
  for (let i = 0; i < message.length; i++) {
    sum += message.charCodeAt(i)
  }
  return String(sum % 256).padStart(3, '0')
}

/**
 * FIXメッセージを構築
 */
export function buildFixMessage(
  msgType: string,
  senderCompId: string,
  targetCompId: string,
  seqNum: number,
  fields: Array<[number, string | number]>
): string {
  // ヘッダーフィールド
  const headerFields: Array<[number, string | number]> = [
    [TAG.MSG_TYPE, msgType],
    [TAG.SENDER_COMP_ID, senderCompId],
    [TAG.TARGET_COMP_ID, targetCompId],
    [TAG.MSG_SEQ_NUM, seqNum],
    [TAG.SENDING_TIME, getFixTimestamp()],
  ]

  // ボディを構築
  const body = [...headerFields, ...fields]
    .map(([tag, value]) => `${tag}=${value}`)
    .join(SOH) + SOH

  // BeginString + BodyLength を追加
  const beginString = `${TAG.BEGIN_STRING}=FIX.4.4${SOH}`
  const bodyLength = `${TAG.BODY_LENGTH}=${body.length}${SOH}`

  // チェックサム計算用の文字列
  const messageWithoutChecksum = beginString + bodyLength + body

  // チェックサムを追加
  const checksum = calculateChecksum(messageWithoutChecksum)
  const fullMessage = messageWithoutChecksum + `${TAG.CHECKSUM}=${checksum}${SOH}`

  return fullMessage
}

/**
 * FIXメッセージをパース
 */
export function parseFixMessage(message: string): Map<number, string> {
  const fields = new Map<number, string>()

  const pairs = message.split(SOH).filter(Boolean)
  for (const pair of pairs) {
    const [tagStr, value] = pair.split('=')
    const tag = parseInt(tagStr, 10)
    if (!isNaN(tag) && value !== undefined) {
      fields.set(tag, value)
    }
  }

  return fields
}

/**
 * メッセージタイプを取得
 */
export function getMessageType(fields: Map<number, string>): string | undefined {
  return fields.get(TAG.MSG_TYPE)
}
