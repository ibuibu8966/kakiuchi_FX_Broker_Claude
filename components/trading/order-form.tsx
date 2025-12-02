'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { usePrices } from '@/lib/hooks/use-prices'
import { orderSchema, OrderInput } from '@/lib/utils/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

interface OrderFormProps {
  onOrderSuccess?: () => void
}

export function OrderForm({ onOrderSuccess }: OrderFormProps) {
  const { price } = usePrices()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      orderType: 'MARKET',
      quantity: 0.1,
    },
  })

  const quantity = watch('quantity')

  const quickLots = [0.01, 0.1, 0.5, 1.0]

  const submitOrder = async (side: 'BUY' | 'SELL') => {
    if (!price) {
      setError('価格が取得できません')
      return
    }

    setIsSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          side,
          orderType: 'MARKET',
          quantity,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '注文に失敗しました')
      }

      setSuccess(`注文が約定しました（${result.filledPrice}）`)
      reset()
      onOrderSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : '注文に失敗しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>新規注文</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* エラー/成功メッセージ */}
          {error && (
            <div className="p-3 rounded-lg bg-red-900/50 border border-red-800 text-red-400 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-lg bg-green-900/50 border border-green-800 text-green-400 text-sm">
              {success}
            </div>
          )}

          {/* ロット数 */}
          <div className="space-y-2">
            <Label>ロット数</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              max="100"
              {...register('quantity', { valueAsNumber: true })}
              error={errors.quantity?.message}
            />
            {/* クイックロット選択 */}
            <div className="flex gap-2">
              {quickLots.map((lot) => (
                <button
                  key={lot}
                  type="button"
                  onClick={() => setValue('quantity', lot)}
                  className={`flex-1 py-1 text-sm rounded border ${
                    quantity === lot
                      ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {lot}
                </button>
              ))}
            </div>
          </div>

          {/* 取引情報 */}
          {price && (
            <div className="p-3 rounded-lg bg-gray-800 text-sm">
              <div className="flex justify-between mb-1">
                <span className="text-gray-400">取引数量</span>
                <span>{(quantity * 10000).toLocaleString()} GBP</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">スプレッド</span>
                <span>{price.spread.toFixed(1)} pips</span>
              </div>
            </div>
          )}

          {/* 注文ボタン */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              type="button"
              variant="sell"
              size="lg"
              onClick={() => submitOrder('SELL')}
              disabled={isSubmitting || !price}
              isLoading={isSubmitting}
            >
              <div className="text-center">
                <p className="text-xs opacity-75">SELL</p>
                <p className="text-lg font-bold">
                  {price ? price.bid.toFixed(3) : '---'}
                </p>
              </div>
            </Button>
            <Button
              type="button"
              variant="buy"
              size="lg"
              onClick={() => submitOrder('BUY')}
              disabled={isSubmitting || !price}
              isLoading={isSubmitting}
            >
              <div className="text-center">
                <p className="text-xs opacity-75">BUY</p>
                <p className="text-lg font-bold">
                  {price ? price.ask.toFixed(3) : '---'}
                </p>
              </div>
            </Button>
          </div>

          {/* 注意書き */}
          <p className="text-xs text-gray-500 text-center">
            成行注文は即時に約定されます
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
