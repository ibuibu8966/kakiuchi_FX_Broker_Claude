import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
          Kakiuchi FX Broker
        </h1>
        <p className="text-xl text-gray-400 mb-8">
          GBP/JPY専用 FX取引プラットフォーム
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">最大500倍レバレッジ</h3>
            <p className="text-gray-400 text-sm">25倍〜500倍から選択可能</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">ゼロカット保証</h3>
            <p className="text-gray-400 text-sm">残高がマイナスになりません</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">リアルタイム価格</h3>
            <p className="text-gray-400 text-sm">FIX APIによる高速配信</p>
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <Link
            href="/register"
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
          >
            新規登録
          </Link>
          <Link
            href="/login"
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition-colors"
          >
            ログイン
          </Link>
        </div>
      </div>
    </main>
  )
}
