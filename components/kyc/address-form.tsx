'use client'

import { UseFormRegister, FieldErrors } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'

// 都道府県リスト
const PREFECTURES = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県',
  '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
  '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県',
  '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県',
  '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
]

interface AddressFormData {
  postalCode: string
  prefecture: string
  city: string
  address1: string
  address2?: string
}

interface AddressFormProps {
  register: UseFormRegister<AddressFormData>
  errors: FieldErrors<AddressFormData>
}

export function AddressForm({ register, errors }: AddressFormProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">住所情報</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="postalCode">郵便番号</Label>
          <Input
            id="postalCode"
            placeholder="123-4567"
            error={errors.postalCode?.message}
            {...register('postalCode')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="prefecture">都道府県</Label>
          <Select
            id="prefecture"
            error={errors.prefecture?.message}
            {...register('prefecture')}
          >
            <option value="">選択してください</option>
            {PREFECTURES.map((pref) => (
              <option key={pref} value={pref}>
                {pref}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="city">市区町村</Label>
        <Input
          id="city"
          placeholder="渋谷区"
          error={errors.city?.message}
          {...register('city')}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address1">番地</Label>
        <Input
          id="address1"
          placeholder="1-2-3"
          error={errors.address1?.message}
          {...register('address1')}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address2">建物名・部屋番号（任意）</Label>
        <Input
          id="address2"
          placeholder="〇〇マンション 101号室"
          error={errors.address2?.message}
          {...register('address2')}
        />
      </div>
    </div>
  )
}
