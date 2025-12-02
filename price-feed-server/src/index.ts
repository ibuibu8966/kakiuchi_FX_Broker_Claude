/**
 * Kakiuchi FX Broker - Price Feed Server
 *
 * FIX 4.4プロトコルでTradeview cTraderから価格を取得し、
 * Pusherを通じてリアルタイムで配信する
 */

import { config, validateConfig } from './config'
import { logger } from './utils/logger'
import { FixClient, PriceData } from './fix/client'
import { PricePublisher } from './pusher/publisher'

// グローバル変数
let fixClient: FixClient | null = null
let publisher: PricePublisher | null = null

/**
 * アプリケーションを開始
 */
async function start(): Promise<void> {
  logger.info('========================================')
  logger.info('Kakiuchi FX Broker - Price Feed Server')
  logger.info('========================================')

  // 設定を検証
  try {
    validateConfig()
    logger.info('Configuration validated')
  } catch (error) {
    logger.error('Configuration error:', error)
    process.exit(1)
  }

  // Pusher Publisherを初期化
  publisher = new PricePublisher()
  publisher.start()

  // FIX Clientを初期化
  fixClient = new FixClient()

  // イベントハンドラを設定
  fixClient.on('logon', () => {
    logger.info('FIX session established')
  })

  fixClient.on('logout', (reason?: string) => {
    logger.warn(`FIX session ended: ${reason || 'Unknown reason'}`)
  })

  fixClient.on('price', (priceData: PriceData) => {
    if (publisher) {
      publisher.updatePrice(priceData)
    }
  })

  fixClient.on('error', (error: Error) => {
    logger.error('FIX client error:', error.message)
  })

  fixClient.on('disconnected', () => {
    logger.warn('FIX connection lost, will attempt to reconnect')
  })

  // FIX接続を開始
  fixClient.connect()

  logger.info('Price Feed Server started')
}

/**
 * 正常終了処理
 */
async function shutdown(): Promise<void> {
  logger.info('Shutting down...')

  if (publisher) {
    publisher.stop()
  }

  if (fixClient) {
    fixClient.disconnect()
  }

  logger.info('Shutdown complete')
  process.exit(0)
}

// シグナルハンドラを設定
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

// 未処理の例外をキャッチ
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error)
  shutdown()
})

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason)
})

// アプリケーションを開始
start().catch((error) => {
  logger.error('Failed to start:', error)
  process.exit(1)
})
