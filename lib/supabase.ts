import { createClient } from '@supabase/supabase-js'

/**
 * Supabase クライアント（Storage用）
 *
 * 主にKYC書類のアップロード・取得に使用
 */

// クライアントサイド用（匿名キー）
export function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase credentials are not defined')
  }

  return createClient(supabaseUrl, supabaseAnonKey)
}

// サーバーサイド用（サービスロールキー）
export function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Supabase admin credentials are not defined')
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Storage バケット名
export const STORAGE_BUCKETS = {
  KYC_DOCUMENTS: 'kyc-documents',
} as const

/**
 * KYC書類をアップロード
 *
 * @param userId ユーザーID
 * @param file アップロードするファイル
 * @param documentType 書類タイプ（id-front, id-back, address-proof）
 * @returns アップロードされたファイルのパス
 */
export async function uploadKycDocument(
  userId: string,
  file: File,
  documentType: string
): Promise<string> {
  const supabase = getSupabaseAdmin()

  // ファイル名を生成（タイムスタンプ付き）
  const timestamp = Date.now()
  const extension = file.name.split('.').pop()
  const fileName = `${userId}/${documentType}-${timestamp}.${extension}`

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.KYC_DOCUMENTS)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new Error(`Failed to upload KYC document: ${error.message}`)
  }

  return data.path
}

/**
 * KYC書類の署名付きURLを取得
 *
 * @param path ファイルパス
 * @param expiresIn 有効期限（秒）
 * @returns 署名付きURL
 */
export async function getKycDocumentUrl(
  path: string,
  expiresIn: number = 3600
): Promise<string> {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.KYC_DOCUMENTS)
    .createSignedUrl(path, expiresIn)

  if (error) {
    throw new Error(`Failed to get signed URL: ${error.message}`)
  }

  return data.signedUrl
}

/**
 * KYC書類を削除
 *
 * @param path ファイルパス
 */
export async function deleteKycDocument(path: string): Promise<void> {
  const supabase = getSupabaseAdmin()

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.KYC_DOCUMENTS)
    .remove([path])

  if (error) {
    throw new Error(`Failed to delete KYC document: ${error.message}`)
  }
}

/**
 * ユーザーのKYC書類一覧を取得
 *
 * @param userId ユーザーID
 * @returns ファイル一覧
 */
export async function listKycDocuments(userId: string) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.KYC_DOCUMENTS)
    .list(userId)

  if (error) {
    throw new Error(`Failed to list KYC documents: ${error.message}`)
  }

  return data
}
