import { buildFixMessage, MSG_TYPE, TAG } from '../../utils/fix-utils'
import { config } from '../../config'

/**
 * Logonメッセージ (35=A) を作成
 */
export function createLogonMessage(seqNum: number): string {
  const fields: Array<[number, string | number]> = [
    [TAG.ENCRYPT_METHOD, 0], // 暗号化なし
    [TAG.HEARTBT_INT, config.fix.heartbeatInterval],
    [TAG.RESET_SEQ_NUM_FLAG, 'Y'], // シーケンス番号をリセット
    [TAG.USERNAME, config.fix.username],
    [TAG.PASSWORD, config.fix.password],
  ]

  return buildFixMessage(
    MSG_TYPE.LOGON,
    config.fix.senderCompId,
    config.fix.targetCompId,
    seqNum,
    fields
  )
}
