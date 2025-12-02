import { buildFixMessage, MSG_TYPE } from '../../utils/fix-utils'
import { config } from '../../config'

/**
 * Logoutメッセージ (35=5) を作成
 */
export function createLogoutMessage(seqNum: number, text?: string): string {
  const fields: Array<[number, string | number]> = []

  if (text) {
    fields.push([58, text]) // Text
  }

  return buildFixMessage(
    MSG_TYPE.LOGOUT,
    config.fix.senderCompId,
    config.fix.targetCompId,
    seqNum,
    fields
  )
}
