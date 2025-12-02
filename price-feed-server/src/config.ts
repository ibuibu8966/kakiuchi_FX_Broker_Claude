import 'dotenv/config'

export const config = {
  fix: {
    host: process.env.FIX_HOST || 'fix.tradeviewforex.com',
    port: parseInt(process.env.FIX_PORT || '5001', 10),
    senderCompId: process.env.FIX_SENDER_COMP_ID || '',
    targetCompId: process.env.FIX_TARGET_COMP_ID || 'TRADEVIEW',
    username: process.env.FIX_USERNAME || '',
    password: process.env.FIX_PASSWORD || '',
    heartbeatInterval: parseInt(process.env.HEARTBEAT_INTERVAL || '30', 10),
  },
  pusher: {
    appId: process.env.PUSHER_APP_ID || '',
    key: process.env.PUSHER_KEY || '',
    secret: process.env.PUSHER_SECRET || '',
    cluster: process.env.PUSHER_CLUSTER || 'ap3',
  },
  app: {
    logLevel: process.env.LOG_LEVEL || 'info',
    priceBroadcastInterval: parseInt(process.env.PRICE_BROADCAST_INTERVAL || '100', 10),
  },
}

// 設定の検証
export function validateConfig(): void {
  const required = [
    ['FIX_SENDER_COMP_ID', config.fix.senderCompId],
    ['FIX_USERNAME', config.fix.username],
    ['FIX_PASSWORD', config.fix.password],
    ['PUSHER_APP_ID', config.pusher.appId],
    ['PUSHER_KEY', config.pusher.key],
    ['PUSHER_SECRET', config.pusher.secret],
  ]

  const missing = required.filter(([, value]) => !value).map(([name]) => name)

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}
