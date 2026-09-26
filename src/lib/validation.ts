import { z } from 'zod'
import { LEVELS } from './types'

// Cùng quy tắc với API (memora-api/src/lib/schemas.ts), thông báo bằng tiếng Việt.

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Vui lòng nhập email')
  .pipe(z.email('Email không hợp lệ').max(254, 'Email quá dài'))

export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự')
  .max(128, 'Mật khẩu tối đa 128 ký tự')

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Vui lòng nhập tên')
  .max(100, 'Tên tối đa 100 ký tự')

/** Chuỗi tùy chọn: trim, rỗng → null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} tối đa ${max} ký tự`)
    .transform((v) => v || null)

export const DECK_LANGUAGES = [
  { value: 'en', label: 'Tiếng Anh (Mỹ)' },
  { value: 'en-GB', label: 'Tiếng Anh (Anh)' },
] as const

export const deckSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tên bộ từ').max(120, 'Tên tối đa 120 ký tự'),
  description: optionalText(500, 'Mô tả'),
  language: z.string().min(1),
})

export const cardSchema = z.object({
  word: z.string().trim().min(1, 'Vui lòng nhập từ').max(100, 'Từ tối đa 100 ký tự'),
  meaning: z.string().trim().min(1, 'Vui lòng nhập nghĩa').max(500, 'Nghĩa tối đa 500 ký tự'),
  ipa: optionalText(100, 'Phiên âm'),
  partOfSpeech: optionalText(40, 'Loại từ'),
  example: optionalText(500, 'Ví dụ'),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
})

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const profileSchema = z.object({
  name: nameSchema,
  timezone: z.string().min(1, 'Vui lòng chọn múi giờ'),
  // Chuỗi rỗng trong select = chưa chọn trình độ
  level: z.union([z.enum(LEVELS), z.literal('')]).transform((v) => (v === '' ? null : v)),
  dailyNewLimit: z.coerce
    .number('Vui lòng nhập một số')
    .int('Vui lòng nhập số nguyên')
    .min(1, 'Tối thiểu 1 thẻ')
    .max(200, 'Tối đa 200 thẻ'),
})

const confirmMatches = {
  path: ['confirmPassword'],
  message: 'Mật khẩu nhập lại không khớp',
}

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, confirmMatches)

/** Tài khoản tạo bằng Google đặt mật khẩu lần đầu: không có mật khẩu hiện tại. */
export const passwordSetSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, confirmMatches)

export const forgotPasswordSchema = z.object({ email: emailSchema })

export const resetPasswordSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, confirmMatches)

/** Chỉ cho phép chuyển hướng về đường dẫn nội bộ (chặn open redirect). */
export function safeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return fallback
  }
  return next
}
