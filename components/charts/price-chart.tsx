'use client'

import { useEffect, useRef, useState } from 'react'
import { usePrices } from '@/lib/hooks/use-prices'

interface CandleData {
  time: number
  open: number
  high: number
  low: number
  close: number
}

export function PriceChart() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<any>(null)
  const candleSeriesRef = useRef<any>(null)
  const { price } = usePrices()
  const [candles, setCandles] = useState<CandleData[]>([])
  const [isChartReady, setIsChartReady] = useState(false)

  // 初期チャートデータを生成（デモ用）
  useEffect(() => {
    const generateDemoData = (): CandleData[] => {
      const data: CandleData[] = []
      const now = Math.floor(Date.now() / 1000)
      let currentPrice = 188.500

      // 過去100本分のデモデータ
      for (let i = 100; i >= 0; i--) {
        const time = now - i * 60 // 1分足
        const change = (Math.random() - 0.5) * 0.3
        const open = currentPrice
        const close = currentPrice + change
        const high = Math.max(open, close) + Math.random() * 0.1
        const low = Math.min(open, close) - Math.random() * 0.1

        data.push({
          time,
          open: parseFloat(open.toFixed(3)),
          high: parseFloat(high.toFixed(3)),
          low: parseFloat(low.toFixed(3)),
          close: parseFloat(close.toFixed(3)),
        })

        currentPrice = close
      }

      return data
    }

    setCandles(generateDemoData())
  }, [])

  // Lightweight Chartsの初期化
  useEffect(() => {
    if (!containerRef.current || candles.length === 0) return

    let chart: any = null

    const initChart = async () => {
      const { createChart, ColorType, CrosshairMode } = await import('lightweight-charts')

      if (!containerRef.current) return

      chart = createChart(containerRef.current, {
        layout: {
          background: { type: ColorType.Solid, color: '#111827' },
          textColor: '#9CA3AF',
        },
        grid: {
          vertLines: { color: '#1F2937' },
          horzLines: { color: '#1F2937' },
        },
        crosshair: {
          mode: CrosshairMode.Normal,
        },
        rightPriceScale: {
          borderColor: '#374151',
          scaleMargins: {
            top: 0.1,
            bottom: 0.1,
          },
        },
        timeScale: {
          borderColor: '#374151',
          timeVisible: true,
          secondsVisible: false,
        },
        width: containerRef.current.clientWidth,
        height: 400,
      })

      const candleSeries = chart.addCandlestickSeries({
        upColor: '#10B981',
        downColor: '#EF4444',
        borderDownColor: '#EF4444',
        borderUpColor: '#10B981',
        wickDownColor: '#EF4444',
        wickUpColor: '#10B981',
      })

      candleSeries.setData(candles)
      chart.timeScale().fitContent()

      chartRef.current = chart
      candleSeriesRef.current = candleSeries
      setIsChartReady(true)
    }

    initChart()

    // リサイズ対応
    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        })
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (chart) {
        chart.remove()
      }
    }
  }, [candles])

  // リアルタイム価格更新
  useEffect(() => {
    if (!isChartReady || !candleSeriesRef.current || !price) return

    const now = Math.floor(Date.now() / 1000)
    const currentMinute = Math.floor(now / 60) * 60
    const midPrice = (price.bid + price.ask) / 2

    // 最新のキャンドルを更新
    const lastCandle = candles[candles.length - 1]
    if (lastCandle && lastCandle.time === currentMinute) {
      // 同じ分なら更新
      const updatedCandle = {
        ...lastCandle,
        high: Math.max(lastCandle.high, midPrice),
        low: Math.min(lastCandle.low, midPrice),
        close: midPrice,
      }
      candleSeriesRef.current.update(updatedCandle)
    } else {
      // 新しい分なら新規キャンドル
      const newCandle: CandleData = {
        time: currentMinute,
        open: midPrice,
        high: midPrice,
        low: midPrice,
        close: midPrice,
      }
      candleSeriesRef.current.update(newCandle)
      setCandles((prev) => [...prev, newCandle])
    }
  }, [price, isChartReady, candles])

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold">GBP/JPY</h3>
          <span className="text-xs text-gray-500">1分足</span>
        </div>
        {price && (
          <div className="text-right">
            <span className="text-lg font-bold">
              {((price.bid + price.ask) / 2).toFixed(3)}
            </span>
          </div>
        )}
      </div>
      <div ref={containerRef} className="w-full" style={{ height: 400 }} />
    </div>
  )
}
