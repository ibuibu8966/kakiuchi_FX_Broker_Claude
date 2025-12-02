import Pusher from 'pusher'
import { config } from '../config'
import { logger } from '../utils/logger'
import type { PriceData } from '../fix/client'

// 価格を内部形式（×10000）に変換
function priceToBigInt(price: number): string {
  return String(Math.round(price * 10000))
}

export class PricePublisher {
  private pusher: Pusher
  private lastPublishedPrice: { bid: string; ask: string } | null = null
  private publishInterval: NodeJS.Timeout | null = null
  private pendingPrice: PriceData | null = null

  constructor() {
    this.pusher = new Pusher({
      appId: config.pusher.appId,
      key: config.pusher.key,
      secret: config.pusher.secret,
      cluster: config.pusher.cluster,
      useTLS: true,
    })
  }

  /**
   * 価格配信を開始
   */
  start(): void {
    if (this.publishInterval) return

    logger.info(`Starting price publisher (interval: ${config.app.priceBroadcastInterval}ms)`)

    this.publishInterval = setInterval(() => {
      this.publishPendingPrice()
    }, config.app.priceBroadcastInterval)
  }

  /**
   * 価格配信を停止
   */
  stop(): void {
    if (this.publishInterval) {
      clearInterval(this.publishInterval)
      this.publishInterval = null
    }
    logger.info('Price publisher stopped')
  }

  /**
   * 価格を更新（即時配信ではなく、次の配信間隔で配信）
   */
  updatePrice(priceData: PriceData): void {
    this.pendingPrice = priceData
  }

  /**
   * 保留中の価格を配信
   */
  private async publishPendingPrice(): Promise<void> {
    if (!this.pendingPrice) return

    const { symbol, bid, ask, timestamp } = this.pendingPrice
    const bidStr = priceToBigInt(bid)
    const askStr = priceToBigInt(ask)

    // 価格が変わっていない場合はスキップ
    if (
      this.lastPublishedPrice &&
      this.lastPublishedPrice.bid === bidStr &&
      this.lastPublishedPrice.ask === askStr
    ) {
      return
    }

    try {
      await this.pusher.trigger('prices', 'price-update', {
        symbol,
        bid: bidStr,
        ask: askStr,
        timestamp,
      })

      this.lastPublishedPrice = { bid: bidStr, ask: askStr }
      logger.debug(`Price published: ${symbol} Bid=${bid} Ask=${ask}`)
    } catch (error) {
      logger.error('Failed to publish price:', error)
    }

    this.pendingPrice = null
  }

  /**
   * 即時に価格を配信（緊急時用）
   */
  async publishImmediately(priceData: PriceData): Promise<void> {
    const { symbol, bid, ask, timestamp } = priceData
    const bidStr = priceToBigInt(bid)
    const askStr = priceToBigInt(ask)

    try {
      await this.pusher.trigger('prices', 'price-update', {
        symbol,
        bid: bidStr,
        ask: askStr,
        timestamp,
      })
      logger.info(`Price published immediately: ${symbol} Bid=${bid} Ask=${ask}`)
    } catch (error) {
      logger.error('Failed to publish price immediately:', error)
    }
  }
}
