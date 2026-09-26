// Kiểu dữ liệu trả về từ memora-api (xem docs/architecture.md của repo API).

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type Level = (typeof LEVELS)[number]

export type User = {
  id: string
  email: string
  name: string
  timezone: string
  level: Level | null
  dailyNewLimit: number
  /** false: tài khoản tạo bằng Google, chưa đặt mật khẩu */
  hasPassword: boolean
  googleLinked: boolean
  createdAt: string
}
