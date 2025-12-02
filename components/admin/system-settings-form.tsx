'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface SystemSettings {
  id: string
  spreadMarkup: number
  commission: number
  maxLeverage: number
  minLotSize: number
  maxLotSize: number
  tradingEnabled: boolean
  maintenanceMode: boolean
}

interface SystemSettingsFormProps {
  settings: SystemSettings
}

export function SystemSettingsForm({ settings }: SystemSettingsFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    spreadMarkup: settings.spreadMarkup,
    commission: settings.commission,
    maxLeverage: settings.maxLeverage,
    minLotSize: settings.minLotSize,
    maxLotSize: settings.maxLotSize,
    tradingEnabled: settings.tradingEnabled,
    maintenanceMode: settings.maintenanceMode,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!confirm('設定を更新しますか？')) return

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        alert('設定を更新しました')
        router.refresh()
      } else {
        const data = await response.json()
        alert(data.error || '更新に失敗しました')
      }
    } catch (error) {
      alert('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label htmlFor="spreadMarkup">スプレッドマークアップ（0.1pips単位）</Label>
          <Input
            id="spreadMarkup"
            type="number"
            min="0"
            max="100"
            value={formData.spreadMarkup}
            onChange={(e) => setFormData({ ...formData, spreadMarkup: parseInt(e.target.value) || 0 })}
          />
          <p className="text-xs text-gray-500 mt-1">
            現在: {(formData.spreadMarkup / 10).toFixed(1)} pips
          </p>
        </div>

        <div>
          <Label htmlFor="commission">手数料（円/ロット）</Label>
          <Input
            id="commission"
            type="number"
            min="0"
            max="10000"
            value={formData.commission}
            onChange={(e) => setFormData({ ...formData, commission: parseInt(e.target.value) || 0 })}
          />
        </div>

        <div>
          <Label htmlFor="maxLeverage">最大レバレッジ</Label>
          <Input
            id="maxLeverage"
            type="number"
            min="1"
            max="1000"
            value={formData.maxLeverage}
            onChange={(e) => setFormData({ ...formData, maxLeverage: parseInt(e.target.value) || 100 })}
          />
        </div>

        <div>
          <Label htmlFor="minLotSize">最小ロットサイズ（×1000）</Label>
          <Input
            id="minLotSize"
            type="number"
            min="1"
            max="1000"
            value={formData.minLotSize}
            onChange={(e) => setFormData({ ...formData, minLotSize: parseInt(e.target.value) || 10 })}
          />
          <p className="text-xs text-gray-500 mt-1">
            現在: {(formData.minLotSize / 1000).toFixed(3)} ロット
          </p>
        </div>

        <div>
          <Label htmlFor="maxLotSize">最大ロットサイズ（×1000）</Label>
          <Input
            id="maxLotSize"
            type="number"
            min="1000"
            max="1000000"
            value={formData.maxLotSize}
            onChange={(e) => setFormData({ ...formData, maxLotSize: parseInt(e.target.value) || 100000 })}
          />
          <p className="text-xs text-gray-500 mt-1">
            現在: {(formData.maxLotSize / 1000).toFixed(3)} ロット
          </p>
        </div>

        <div className="border-t border-gray-700 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>取引有効</Label>
              <p className="text-xs text-gray-500">無効にすると新規注文ができなくなります</p>
            </div>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tradingEnabled: !formData.tradingEnabled })}
              className={`w-12 h-6 rounded-full transition-colors ${
                formData.tradingEnabled ? 'bg-green-600' : 'bg-gray-600'
              }`}
            >
              <span
                className={`block w-5 h-5 bg-white rounded-full transition-transform ${
                  formData.tradingEnabled ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label>メンテナンスモード</Label>
            <p className="text-xs text-gray-500">有効にするとユーザーがログインできなくなります</p>
          </div>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, maintenanceMode: !formData.maintenanceMode })}
            className={`w-12 h-6 rounded-full transition-colors ${
              formData.maintenanceMode ? 'bg-red-600' : 'bg-gray-600'
            }`}
          >
            <span
              className={`block w-5 h-5 bg-white rounded-full transition-transform ${
                formData.maintenanceMode ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting} isLoading={isSubmitting} className="w-full">
        設定を保存
      </Button>
    </form>
  )
}
