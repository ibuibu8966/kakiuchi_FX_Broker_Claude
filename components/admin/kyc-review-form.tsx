'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

interface KycReviewFormProps {
  userId: string
}

export function KycReviewForm({ userId }: KycReviewFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)

  const handleApprove = async () => {
    if (!confirm('このKYC申請を承認しますか？')) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/admin/kyc/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })

      if (response.ok) {
        router.push('/admin/kyc')
        router.refresh()
      } else {
        const data = await response.json()
        alert(data.error || '承認に失敗しました')
      }
    } catch (error) {
      alert('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('却下理由を入力してください')
      return
    }

    if (!confirm('このKYC申請を却下しますか？')) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/admin/kyc/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          reason: rejectReason,
        }),
      })

      if (response.ok) {
        router.push('/admin/kyc')
        router.refresh()
      } else {
        const data = await response.json()
        alert(data.error || '却下に失敗しました')
      }
    } catch (error) {
      alert('エラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {showRejectForm ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">却下理由</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="却下理由を入力してください..."
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowRejectForm(false)}
              disabled={isSubmitting}
            >
              キャンセル
            </Button>
            <Button
              variant="sell"
              onClick={handleReject}
              disabled={isSubmitting || !rejectReason.trim()}
              isLoading={isSubmitting}
            >
              却下する
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setShowRejectForm(true)}
            disabled={isSubmitting}
            className="flex-1"
          >
            却下
          </Button>
          <Button
            variant="buy"
            onClick={handleApprove}
            disabled={isSubmitting}
            isLoading={isSubmitting}
            className="flex-1"
          >
            承認
          </Button>
        </div>
      )}
    </div>
  )
}
