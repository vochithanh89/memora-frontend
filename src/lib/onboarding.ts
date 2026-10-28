import type { AgeGroup, Level } from './types'

// Khảo sát ban đầu. Mã phải khớp với API (memora-api/src/lib/schemas.ts): LEARNING_GOALS,
// INTERESTS, DAILY_MINUTES. Ở đây chỉ thêm nhãn tiếng Việt.

export const ONBOARDING_PATH = '/onboarding'
/** Bài kiểm tra trình độ: làm được cả khi chưa xong khảo sát */
export const PLACEMENT_PATH = '/placement-test'

/**
 * User chưa làm (cũng chưa bỏ qua) khảo sát thì mọi trang cần đăng nhập đều chuyển tới
 * /onboarding. Trang public (landing, xác thực email…), chính trang khảo sát và bài kiểm tra
 * trình độ thì không.
 */
export function onboardingRedirect(
  path: string,
  search: string,
  needsOnboarding: boolean,
  publicPaths: ReadonlySet<string>,
): string | null {
  if (!needsOnboarding || publicPaths.has(path)) return null
  if (path === ONBOARDING_PATH || path === PLACEMENT_PATH) return null
  return `${ONBOARDING_PATH}?next=${encodeURIComponent(`${path}${search}`)}`
}

/** Mô tả "làm được gì" của từng trình độ, giúp người học tự đánh giá. */
export const LEVEL_CAN_DO: Record<Level, string> = {
  A1: 'Biết một ít từ và câu chào hỏi đơn giản',
  A2: 'Hiểu câu ngắn về chủ đề quen thuộc như mua sắm, gia đình',
  B1: 'Giao tiếp được khi đi du lịch, kể lại trải nghiệm của mình',
  B2: 'Xem phim, đọc báo hiểu phần lớn; thảo luận khá trôi chảy',
  C1: 'Dùng tiếng Anh linh hoạt trong học tập và công việc',
  C2: 'Hiểu gần như mọi thứ, diễn đạt tinh tế và chính xác',
}

export const LEARNING_GOALS = {
  communication: 'Giao tiếp hằng ngày',
  work: 'Công việc',
  exam: 'Thi chứng chỉ (IELTS, TOEIC…)',
  study: 'Học tập, du học',
  travel: 'Du lịch',
  entertainment: 'Giải trí: phim, nhạc, sách',
} as const
export type LearningGoal = keyof typeof LEARNING_GOALS

export const INTERESTS = {
  daily_life: 'Đời sống hằng ngày',
  relationships: 'Gia đình & các mối quan hệ',
  food: 'Ẩm thực',
  travel: 'Du lịch',
  nature: 'Thiên nhiên & động vật',
  health: 'Sức khỏe & tâm lý',
  work_business: 'Công việc & kinh doanh',
  science_tech: 'Khoa học & công nghệ',
  education: 'Giáo dục & học thuật',
  culture_entertainment: 'Văn hóa & giải trí',
  society_environment: 'Xã hội & môi trường',
  idioms: 'Thành ngữ & cụm từ',
} as const
export type Interest = keyof typeof INTERESTS

/** Nhóm tuổi (F15): khớp AGE_GROUPS của API. Dùng để gợi ý và lọc thư viện bộ từ. */
export const AGE_GROUP_LABELS: Record<AgeGroup, { label: string; hint: string }> = {
  kids: { label: 'Trẻ em', hint: '6–11 tuổi' },
  teens: { label: 'Thiếu niên', hint: '12–17 tuổi' },
  adults: { label: 'Người lớn', hint: 'Từ 18 tuổi' },
}

/** Số phút mỗi ngày; API đổi thành số từ mới mỗi ngày (cùng con số). */
export const DAILY_MINUTES = [
  { minutes: 5, label: 'Thong thả', hint: '5 từ mới mỗi ngày' },
  { minutes: 10, label: 'Vừa phải', hint: '10 từ mới mỗi ngày' },
  { minutes: 20, label: 'Chăm chỉ', hint: '20 từ mới mỗi ngày' },
  { minutes: 30, label: 'Tăng tốc', hint: '30 từ mới mỗi ngày' },
] as const
export type DailyMinutes = (typeof DAILY_MINUTES)[number]['minutes']
