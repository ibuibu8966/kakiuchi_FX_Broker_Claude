import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // トレーディングプラットフォーム用カラー
        profit: '#10b981',  // 緑 - 利益
        loss: '#ef4444',    // 赤 - 損失
        bid: '#10b981',     // Bid価格
        ask: '#ef4444',     // Ask価格
      },
    },
  },
  plugins: [],
}
export default config
