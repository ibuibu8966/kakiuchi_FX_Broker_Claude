import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Tailwind CSSクラスをマージするユーティリティ
 * clsx + tailwind-merge の組み合わせ
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
