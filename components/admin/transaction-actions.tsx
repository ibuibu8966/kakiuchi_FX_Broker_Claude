'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

interface TransactionActionsProps {
  transactionId: string
}

export function TransactionActions({ transactionId }: TransactionActionsProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAction = async (action: 'approve' | 'reject') => {
    const message = action === 'approve'
      ? 'この入出金申請を承認しますか？'
      : 'この入出金申請を却下しますか？'

    if (!confirm(message)) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/admin/transactions/${transactionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      if (response.ok) {
        router.refresh()
      } else {
        const data = await response.json()
        alert(data.error || '処理に失敗しました')
      }
    } catch (error) {
      alert('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAction('reject')}
        disabled={isSubmitting}
      >
        却下
      </Button>
      <Button
        variant="buy"
        size="sm"
        onClick={() => handleAction('approve')}
        disabled={isSubmitting}
        isLoading={isSubmitting}
      >
        承認
      </Button>
    </div>
  )
}
