'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

interface LeverageSelectorProps {
  accountId: string
  currentLeverage: number
}

const LEVERAGE_OPTIONS = [25, 50, 100, 200, 500]

export function LeverageSelector({ accountId, currentLeverage }: LeverageSelectorProps) {
  const router = useRouter()
  const [selectedLeverage, setSelectedLeverage] = useState(currentLeverage)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (selectedLeverage === currentLeverage) return

    if (!confirm(`レバレッジを${selectedLeverage}倍に変更しますか？\n\n※ポジション保有中の場合、証拠金維持率に影響があります。`)) {
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/account/leverage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leverage: selectedLeverage }),
      })

      if (response.ok) {
        router.refresh()
      } else {
        const data = await response.json()
        setError(data.error || '変更に失敗しました')
      }
    } catch (err) {
      setError('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-red-900/50 border border-red-800 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div>
        <p className="text-sm text-gray-500 mb-2">現在のレバレッジ</p>
        <p className="text-2xl font-bold">{currentLeverage}倍</p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {LEVERAGE_OPTIONS.map((leverage) => (
          <button
            key={leverage}
            type="button"
            onClick={() => setSelectedLeverage(leverage)}
            className={`py-3 text-sm font-medium rounded-lg border transition-colors ${
              selectedLeverage === leverage
                ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            {leverage}倍
          </button>
        ))}
      </div>

      <div className="p-3 rounded-lg bg-gray-800 text-sm">
        <h4 className="font-medium mb-2">レバレッジ変更の注意点</h4>
        <ul className="text-gray-400 space-y-1 text-xs">
          <li>・レバレッジを上げると必要証拠金が減少します</li>
          <li>・レバレッジを下げると必要証拠金が増加します</li>
          <li>・ポジション保有中は証拠金維持率に影響があります</li>
          <li>・証拠金維持率が100%を下回る場合は変更できません</li>
        </ul>
      </div>

      {selectedLeverage !== currentLeverage && (
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          isLoading={isSubmitting}
          className="w-full"
        >
          レバレッジを{selectedLeverage}倍に変更
        </Button>
      )}
    </div>
  )
}
