// Kiểu dữ liệu trả về từ /v1/admin/* (F18, xem docs/architecture.md của repo API).

import type { AgeGroup, CardFields, LearnerProfile, Level, PaymentStatus } from './types'

export type UserPlan = 'premium' | 'trial' | 'free'

export type AdminUser = {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  level: Level | null
  timezone: string
  emailVerified: boolean
  lockedAt: string | null
  lockedReason: string | null
  plan: UserPlan
  premiumUntil: string | null
  trialSecondsLeft: number
  createdAt: string
  deckCount: number
  lastReviewAt: string | null
}

export type AdminUserList = { items: AdminUser[]; total: number; page: number; limit: number }

export type AuditLog = {
  id: number
  action: string
  targetType: string
  targetId: string
  data: Record<string, unknown>
  createdAt: string
  /** null: admin đã bị xóa */
  adminEmail: string | null
}

export type AdminUserDetail = {
  user: AdminUser
  profile: LearnerProfile | null
  placement: { level: Level; correct: number; total: number; createdAt: string }[]
  decks: { id: string; title: string; cardCount: number; fromLibrary: boolean; createdAt: string }[]
  activity: { totalReviews: number; reviews30: number; activeDays30: number; mastered: number }
  payments: {
    id: string
    txnRef: string
    amount: number
    status: PaymentStatus
    responseCode: string | null
    createdAt: string
    paidAt: string | null
  }[]
  ai: { total: number; last30: number }
  auditLogs: AuditLog[]
}

export type AdminOverview = {
  users: {
    total: number
    new7: number
    new30: number
    verified: number
    locked: number
    premium: number
    trial: number
  }
  activeLearners: { day: number; week: number; month: number }
  revenue: { thisMonth: number; lastMonth: number; total: number; paidThisMonth: number }
  aiToday: { calls: number; cached: number; errors: number; tokens: number }
  /** Trình độ theo lần kiểm tra gần nhất của mỗi người (F14) */
  placement: { level: Level; count: number }[]
}

export type AdminTimelineDay = {
  date: string
  signups: number
  activeLearners: number
  revenue: number
}

export type PaymentDisplayStatus = PaymentStatus | 'expired'

export type AdminRevenue = {
  days: number
  summary: {
    revenue: number
    paid: number
    failed: number
    cancelled: number
    expired: number
    payers: number
    firstTime: number
    renewals: number
    arppu: number | null
    successRate: number | null
    activePremium: number
    signups: number
    converted: number
    conversionRate: number | null
  }
  timeline: { date: string; revenue: number; paid: number; failed: number }[]
  expiringSoon: { id: string; email: string; name: string; premiumUntil: string }[]
}

export type AdminPayment = {
  id: string
  txnRef: string
  amount: number
  months: number
  status: PaymentDisplayStatus
  responseCode: string | null
  transactionNo: string | null
  bankCode: string | null
  createdAt: string
  paidAt: string | null
  userId: string | null
  userEmail: string | null
  userName: string | null
}

export type AdminPaymentList = {
  items: AdminPayment[]
  total: number
  page: number
  limit: number
}

// --- Đợt 2: nội dung ---

export type AdminLibraryDeck = {
  id: string
  slug: string
  title: string
  description: string
  level: Level
  topic: string
  interests: string[]
  ageGroups: AgeGroup[]
  language: string
  cardCount: number
  sortOrder: number
  isPublished: boolean
  updatedAt: string
  /** Số người đã thêm bộ này */
  addCount: number
}

export type AdminLibraryCard = CardFields & {
  id: string
  position: number
  difficulty: number | null
  wordLevel: Level | null
}

export type AdminWord = {
  word: string
  score: number
  cefrLevel: Level | null
  source: 'ai' | 'manual'
  model: string
  updatedAt: string
  cardCount: number
}

export type AdminWordList = {
  items: AdminWord[]
  total: number
  page: number
  limit: number
  distribution: { score: number; count: number }[]
}

export type ForgottenWord = {
  word: string
  reviews: number
  lapses: number
  learners: number
  lapseRate: number
  score: number | null
  cefrLevel: Level | null
}

export type AiTask = 'autofill' | 'text_to_deck' | 'difficulty'

export type AiCacheEntry = {
  inputHash: string
  task: AiTask
  response: unknown
  createdAt: string
}

// --- Đợt 3: hệ thống ---

export type AdminSettings = {
  premiumPriceVnd: number
  premiumDays: number
  trialMinutes: number
  freeDeckLimit: number
  aiDailyLimit: number
  aiEnabled: boolean
  aiInputPricePerMillion: number
  aiOutputPricePerMillion: number
  announcement: { active: boolean; message: string; tone: 'info' | 'warning' }
}

export type AiLog = {
  id: number
  task: AiTask
  status: 'success' | 'cached' | 'error'
  model: string | null
  tokensIn: number | null
  tokensOut: number | null
  latencyMs: number | null
  error: string | null
  createdAt: string
  userId: string
  userEmail: string | null
}

export type AiSummary = {
  days: number
  tasks: {
    task: AiTask
    calls: number
    cached: number
    errors: number
    tokensIn: number
    tokensOut: number
    avgLatencyMs: number | null
    costUsd: number | null
  }[]
  total: {
    calls: number
    errors: number
    tokensIn: number
    tokensOut: number
    costUsd: number | null
  }
  pricing: { inputPerMillion: number; outputPerMillion: number }
}

export type SystemStatus = {
  env: string
  database: { ok: boolean; latencyMs: number; version: string | null; error?: string }
  config: { missing: string[] }
  integrations: {
    gemini: { configured: boolean; model: string }
    resend: { configured: boolean; from: string | null }
    google: { configured: boolean }
    vnpay: { configured: boolean; sandbox: boolean }
  }
  appUrl: string | null
  /** Admin mặc định (biến ADMIN_EMAILS) */
  adminEmails: string[]
  tables: { table: string; rows: number }[]
}

export type Paged<T> = { items: T[]; total: number; page: number; limit: number }
