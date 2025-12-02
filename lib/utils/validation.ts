/**
 * バリデーションユーティリティ
 */

import { z } from 'zod'

// ====================
// 認証関連
// ====================

export const emailSchema = z
  .string()
  .min(1, 'メールアドレスを入力してください')
  .email('有効なメールアドレスを入力してください')

export const passwordSchema = z
  .string()
  .min(8, 'パスワードは8文字以上で入力してください')
  .max(100, 'パスワードは100文字以内で入力してください')
  .regex(/[a-z]/, '小文字を含めてください')
  .regex(/[A-Z]/, '大文字を含めてください')
  .regex(/[0-9]/, '数字を含めてください')

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'パスワードを入力してください'),
})

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  name: z.string().min(1, '名前を入力してください').max(100),
  phone: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'パスワードが一致しません',
  path: ['confirmPassword'],
})

// ====================
// KYC関連
// ====================

export const addressSchema = z.object({
  postalCode: z
    .string()
    .min(1, '郵便番号を入力してください')
    .regex(/^\d{3}-?\d{4}$/, '郵便番号の形式が正しくありません'),
  prefecture: z.string().min(1, '都道府県を選択してください'),
  city: z.string().min(1, '市区町村を入力してください'),
  address1: z.string().min(1, '番地を入力してください'),
  address2: z.string().optional(),
})

export const kycDocumentSchema = z.object({
  idDocumentType: z.enum(['DRIVERS_LICENSE', 'PASSPORT', 'MY_NUMBER_CARD', 'RESIDENCE_CARD'], {
    errorMap: () => ({ message: '身分証明書の種類を選択してください' }),
  }),
  addressDocumentType: z.enum(['UTILITY_BILL', 'BANK_STATEMENT', 'TAX_DOCUMENT', 'RESIDENCE_CERT'], {
    errorMap: () => ({ message: '住所確認書類の種類を選択してください' }),
  }),
})

// ====================
// 取引関連
// ====================

export const orderSchema = z.object({
  side: z.enum(['BUY', 'SELL']),
  orderType: z.enum(['MARKET', 'LIMIT', 'STOP']),
  quantity: z
    .number()
    .min(0.01, '最小ロット数は0.01です')
    .max(100, '最大ロット数は100です'),
  price: z.number().optional(),
  stopLoss: z.number().optional(),
  takeProfit: z.number().optional(),
}).refine((data) => {
  // 指値/逆指値注文には価格が必要
  if (data.orderType !== 'MARKET' && !data.price) {
    return false
  }
  return true
}, {
  message: '指値/逆指値注文には価格を指定してください',
  path: ['price'],
})

export const closePositionSchema = z.object({
  positionId: z.string().min(1),
  quantity: z.number().optional(), // 部分決済用（未指定で全決済）
})

export const updateSlTpSchema = z.object({
  positionId: z.string().min(1),
  stopLoss: z.number().nullable().optional(),
  takeProfit: z.number().nullable().optional(),
})

// ====================
// 口座関連
// ====================

export const leverageSchema = z.object({
  leverage: z.enum(['25', '50', '100', '200', '500']).transform(Number),
})

// ====================
// 入出金関連
// ====================

export const depositSchema = z.object({
  amount: z
    .number()
    .min(10000, '最小入金額は10,000円です')
    .max(100000000, '最大入金額は1億円です'),
  bankName: z.string().min(1, '銀行名を入力してください'),
  bankBranch: z.string().min(1, '支店名を入力してください'),
  bankAccountName: z.string().min(1, '口座名義を入力してください'),
})

export const withdrawalSchema = z.object({
  amount: z
    .number()
    .min(10000, '最小出金額は10,000円です'),
  bankName: z.string().min(1, '銀行名を入力してください'),
  bankBranch: z.string().min(1, '支店名を入力してください'),
  bankAccountType: z.enum(['普通', '当座']),
  bankAccountNumber: z
    .string()
    .min(1, '口座番号を入力してください')
    .regex(/^\d{7}$/, '口座番号は7桁の数字で入力してください'),
  bankAccountName: z.string().min(1, '口座名義を入力してください'),
})

// ====================
// 管理者関連
// ====================

export const systemSettingsSchema = z.object({
  spreadMarkup: z
    .number()
    .min(0, 'スプレッドは0以上で設定してください')
    .max(100, 'スプレッドは10pips以下で設定してください'),
  commissionPerLot: z
    .number()
    .min(0, '手数料は0以上で設定してください'),
  maxLeverage: z.enum(['25', '50', '100', '200', '500']).transform(Number),
  liquidationLevel: z
    .number()
    .min(0, 'ロスカット水準は0%以上で設定してください')
    .max(100, 'ロスカット水準は100%以下で設定してください'),
  tradingEnabled: z.boolean(),
})

export const kycReviewSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(['approve', 'reject']),
  rejectedReason: z.string().optional(),
}).refine((data) => {
  if (data.action === 'reject' && !data.rejectedReason) {
    return false
  }
  return true
}, {
  message: '却下理由を入力してください',
  path: ['rejectedReason'],
})

export const transactionReviewSchema = z.object({
  transactionId: z.string().min(1),
  action: z.enum(['approve', 'reject', 'complete']),
  note: z.string().optional(),
})

// ====================
// 型エクスポート
// ====================

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type AddressInput = z.infer<typeof addressSchema>
export type KycDocumentInput = z.infer<typeof kycDocumentSchema>
export type OrderInput = z.infer<typeof orderSchema>
export type ClosePositionInput = z.infer<typeof closePositionSchema>
export type UpdateSlTpInput = z.infer<typeof updateSlTpSchema>
export type LeverageInput = z.infer<typeof leverageSchema>
export type DepositInput = z.infer<typeof depositSchema>
export type WithdrawalInput = z.infer<typeof withdrawalSchema>
export type SystemSettingsInput = z.infer<typeof systemSettingsSchema>
export type KycReviewInput = z.infer<typeof kycReviewSchema>
export type TransactionReviewInput = z.infer<typeof transactionReviewSchema>
