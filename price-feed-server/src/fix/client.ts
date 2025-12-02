import * as net from 'net'
import { EventEmitter } from 'events'
import { config } from '../config'
import { logger } from '../utils/logger'
import {
  parseFixMessage,
  getMessageType,
  MSG_TYPE,
  TAG,
  SOH,
} from '../utils/fix-utils'
import { createLogonMessage } from './messages/logon'
import { createHeartbeatMessage } from './messages/heartbeat'
import { createMarketDataRequestMessage } from './messages/market-data-request'
import { createLogoutMessage } from './messages/logout'

export interface PriceData {
  symbol: string
  bid: number
  ask: number
  timestamp: number
}

export class FixClient extends EventEmitter {
  private socket: net.Socket | null = null
  private seqNum = 1
  private isConnected = false
  private isLoggedIn = false
  private heartbeatTimer: NodeJS.Timeout | null = null
  private reconnectTimer: NodeJS.Timeout | null = null
  private buffer = ''
  private readonly mdReqId = 'GBPJPY-001'

  constructor() {
    super()
  }

  /**
   * FIXサーバーに接続
   */
  connect(): void {
    if (this.socket) {
      this.disconnect()
    }

    logger.info(`Connecting to FIX server: ${config.fix.host}:${config.fix.port}`)

    this.socket = new net.Socket()

    this.socket.on('connect', () => {
      logger.info('TCP connection established')
      this.isConnected = true
      this.sendLogon()
    })

    this.socket.on('data', (data) => {
      this.handleData(data)
    })

    this.socket.on('error', (err) => {
      logger.error('Socket error:', err.message)
      this.emit('error', err)
    })

    this.socket.on('close', () => {
      logger.info('Connection closed')
      this.isConnected = false
      this.isLoggedIn = false
      this.stopHeartbeat()
      this.emit('disconnected')
      this.scheduleReconnect()
    })

    this.socket.connect(config.fix.port, config.fix.host)
  }

  /**
   * 切断
   */
  disconnect(): void {
    this.stopHeartbeat()
    this.cancelReconnect()

    if (this.isLoggedIn) {
      this.sendLogout()
    }

    if (this.socket) {
      this.socket.destroy()
      this.socket = null
    }

    this.isConnected = false
    this.isLoggedIn = false
    this.seqNum = 1
  }

  /**
   * 受信データを処理
   */
  private handleData(data: Buffer): void {
    this.buffer += data.toString()

    // 完全なメッセージを抽出
    while (true) {
      const checksumIndex = this.buffer.indexOf(`${TAG.CHECKSUM}=`)
      if (checksumIndex === -1) break

      const endIndex = this.buffer.indexOf(SOH, checksumIndex)
      if (endIndex === -1) break

      const message = this.buffer.substring(0, endIndex + 1)
      this.buffer = this.buffer.substring(endIndex + 1)

      this.processMessage(message)
    }
  }

  /**
   * FIXメッセージを処理
   */
  private processMessage(message: string): void {
    const fields = parseFixMessage(message)
    const msgType = getMessageType(fields)

    logger.debug(`Received message type: ${msgType}`)

    switch (msgType) {
      case MSG_TYPE.LOGON:
        this.handleLogon(fields)
        break
      case MSG_TYPE.LOGOUT:
        this.handleLogout(fields)
        break
      case MSG_TYPE.HEARTBEAT:
        logger.debug('Heartbeat received')
        break
      case MSG_TYPE.TEST_REQUEST:
        this.handleTestRequest(fields)
        break
      case MSG_TYPE.MARKET_DATA_SNAPSHOT:
      case MSG_TYPE.MARKET_DATA_INCREMENTAL:
        this.handleMarketData(fields)
        break
      case MSG_TYPE.MARKET_DATA_REQUEST_REJECT:
        this.handleMarketDataReject(fields)
        break
      case MSG_TYPE.REJECT:
        this.handleReject(fields)
        break
      default:
        logger.warn(`Unknown message type: ${msgType}`)
    }
  }

  /**
   * Logon応答を処理
   */
  private handleLogon(fields: Map<number, string>): void {
    logger.info('Logon successful')
    this.isLoggedIn = true
    this.startHeartbeat()
    this.emit('logon')

    // Market Data購読を開始
    this.subscribeMarketData()
  }

  /**
   * Logout応答を処理
   */
  private handleLogout(fields: Map<number, string>): void {
    const text = fields.get(58) // Text
    logger.info(`Logout received: ${text || 'No reason'}`)
    this.isLoggedIn = false
    this.emit('logout', text)
  }

  /**
   * TestRequest応答を処理
   */
  private handleTestRequest(fields: Map<number, string>): void {
    const testReqId = fields.get(112)
    logger.debug(`TestRequest received, responding with heartbeat`)
    this.sendHeartbeat(testReqId)
  }

  /**
   * Market Dataを処理
   */
  private handleMarketData(fields: Map<number, string>): void {
    const symbol = fields.get(TAG.SYMBOL)
    if (symbol !== 'GBP/JPY') return

    let bid: number | undefined
    let ask: number | undefined

    // Market Dataエントリーを解析
    // 注: 実際のFIXメッセージでは複数のエントリーがあり、
    // より複雑なパースが必要な場合があります
    const entries = this.parseMarketDataEntries(fields)

    for (const entry of entries) {
      if (entry.type === 0) {
        // Bid
        bid = entry.price
      } else if (entry.type === 1) {
        // Offer (Ask)
        ask = entry.price
      }
    }

    if (bid !== undefined && ask !== undefined) {
      const priceData: PriceData = {
        symbol: 'GBPJPY',
        bid,
        ask,
        timestamp: Date.now(),
      }
      logger.debug(`Price update: Bid=${bid}, Ask=${ask}`)
      this.emit('price', priceData)
    }
  }

  /**
   * Market Dataエントリーをパース
   */
  private parseMarketDataEntries(
    fields: Map<number, string>
  ): Array<{ type: number; price: number; size?: number }> {
    const entries: Array<{ type: number; price: number; size?: number }> = []

    // 簡易パース - 実際のFIXメッセージの構造に応じて調整が必要
    // NoMDEntries (268) の値を取得
    const noEntries = parseInt(fields.get(TAG.NO_MD_ENTRIES) || '0', 10)

    // 簡易実装: MDEntryType (269) と MDEntryPx (270) を直接取得
    // 実際のパースはメッセージ構造に依存
    const entryType = fields.get(TAG.MD_ENTRY_TYPE)
    const entryPx = fields.get(TAG.MD_ENTRY_PX)

    if (entryType !== undefined && entryPx !== undefined) {
      entries.push({
        type: parseInt(entryType, 10),
        price: parseFloat(entryPx),
      })
    }

    return entries
  }

  /**
   * Market Data Rejectを処理
   */
  private handleMarketDataReject(fields: Map<number, string>): void {
    const reason = fields.get(58) // Text
    logger.error(`Market Data Request rejected: ${reason}`)
    this.emit('marketDataReject', reason)
  }

  /**
   * Rejectを処理
   */
  private handleReject(fields: Map<number, string>): void {
    const reason = fields.get(58) // Text
    const refSeqNum = fields.get(45) // RefSeqNum
    logger.error(`Message rejected (RefSeqNum=${refSeqNum}): ${reason}`)
  }

  /**
   * Logonを送信
   */
  private sendLogon(): void {
    const message = createLogonMessage(this.seqNum++)
    this.send(message)
    logger.info('Logon message sent')
  }

  /**
   * Logoutを送信
   */
  private sendLogout(): void {
    const message = createLogoutMessage(this.seqNum++)
    this.send(message)
    logger.info('Logout message sent')
  }

  /**
   * Heartbeatを送信
   */
  private sendHeartbeat(testReqId?: string): void {
    const message = createHeartbeatMessage(this.seqNum++, testReqId)
    this.send(message)
  }

  /**
   * Market Data購読を開始
   */
  private subscribeMarketData(): void {
    const message = createMarketDataRequestMessage(this.seqNum++, this.mdReqId)
    this.send(message)
    logger.info('Market Data Request sent for GBP/JPY')
  }

  /**
   * メッセージを送信
   */
  private send(message: string): void {
    if (this.socket && this.isConnected) {
      this.socket.write(message)
      logger.debug(`Sent: ${message.replace(/\x01/g, '|')}`)
    }
  }

  /**
   * Heartbeatタイマーを開始
   */
  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      if (this.isLoggedIn) {
        this.sendHeartbeat()
      }
    }, config.fix.heartbeatInterval * 1000)
  }

  /**
   * Heartbeatタイマーを停止
   */
  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  /**
   * 再接続をスケジュール
   */
  private scheduleReconnect(): void {
    this.cancelReconnect()
    logger.info('Scheduling reconnection in 5 seconds...')
    this.reconnectTimer = setTimeout(() => {
      this.connect()
    }, 5000)
  }

  /**
   * 再接続をキャンセル
   */
  private cancelReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }
}
