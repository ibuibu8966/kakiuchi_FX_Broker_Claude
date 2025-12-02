import { buildFixMessage, MSG_TYPE } from '../../utils/fix-utils'
import { config } from '../../config'

/**
 * Heartbeatメッセージ (35=0) を作成
 */
export function createHeartbeatMessage(seqNum: number, testReqId?: string): string {
  const fields: Array<[number, string | number]> = []

  // TestRequestへの応答の場合はTestReqIDを含める
  if (testReqId) {
    fields.push([112, testReqId]) // TestReqID
  }

  return buildFixMessage(
    MSG_TYPE.HEARTBEAT,
    config.fix.senderCompId,
    config.fix.targetCompId,
    seqNum,
    fields
  )
}
