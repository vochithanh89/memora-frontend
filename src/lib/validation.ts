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
