'use client'

import { useState, useCallback } from 'react'
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

interface DocumentUploadProps {
  label: string
  description: string
  accept?: string
  maxSize?: number // MB
  value?: File | null
  onChange: (file: File | null) => void
  error?: string
}

export function DocumentUpload({
  label,
  description,
  accept = 'image/jpeg,image/png,application/pdf',
  maxSize = 5,
  value,
  onChange,
  error,
}: DocumentUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }, [])

  const handleFile = (file: File) => {
    // ファイルサイズチェック
    if (file.size > maxSize * 1024 * 1024) {
      alert(`ファイルサイズは${maxSize}MB以下にしてください`)
      return
    }

    // ファイルタイプチェック
    const allowedTypes = accept.split(',')
    if (!allowedTypes.includes(file.type)) {
      alert('対応していないファイル形式です')
      return
    }

    // プレビュー生成
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    } else {
      setPreviewUrl(null)
    }

    onChange(file)
  }

  const handleRemove = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    onChange(null)
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <p className="text-xs text-gray-500 mb-2">{description}</p>

      {value ? (
        <div className="relative p-4 border border-gray-700 rounded-lg bg-gray-800">
          <div className="flex items-center gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="プレビュー"
                className="w-20 h-20 object-cover rounded"
              />
            ) : (
              <div className="w-20 h-20 bg-gray-700 rounded flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-profit" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{value.name}</p>
              <p className="text-xs text-gray-500">
                {(value.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'relative p-8 border-2 border-dashed rounded-lg text-center transition-colors cursor-pointer',
            isDragging
              ? 'border-blue-500 bg-blue-500/10'
              : error
              ? 'border-red-500 bg-red-500/10'
              : 'border-gray-700 hover:border-gray-600 bg-gray-800/50'
          )}
        >
          <input
            type="file"
            accept={accept}
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <Upload className={cn(
            'w-10 h-10 mx-auto mb-3',
            isDragging ? 'text-blue-500' : 'text-gray-500'
          )} />
          <p className="text-sm text-gray-400">
            ドラッグ＆ドロップ または クリックして選択
          </p>
          <p className="text-xs text-gray-500 mt-1">
            JPEG, PNG, PDF（最大{maxSize}MB）
          </p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}
    </div>
  )
}
