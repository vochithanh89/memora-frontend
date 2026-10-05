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
  /** Chưa làm (cũng chưa bỏ qua) khảo sát ban đầu → middleware chuyển tới /onboarding */
  needsOnboarding: boolean
  createdAt: string
}

/** Kết quả khảo sát ban đầu (`GET /v1/me/learning-profile`) */
export type LearnerProfile = {
  level: Level | null
  targetLevel: Level | null
  goals: string[]
  interests: string[]
  dailyMinutes: number | null
  completedAt: string | null
  skippedAt: string | null
}

export type DeckProgress = {
  /** Chưa học lần nào */
  new: number
  /** Lần ôn gần nhất chưa nhớ */
  learning: number
  /** Lần ôn gần nhất đã nhớ */
  mastered: number
  /** Đến hạn ôn */
  due: number
}

export type Deck = {
  id: string
  title: string
  description: string | null
  /** Mã ngôn ngữ của từ vựng (BCP 47), dùng để chọn giọng phát âm */
  language: string
  cardCount: number
  createdAt: string
  updatedAt: string
  progress: DeckProgress
}

export type DeckList = { items: Deck[]; total: number; page: number; limit: number }

export type CardStatus = 'new' | 'learning' | 'mastered'

export type CardFields = {
  word: string
  meaning: string
  ipa: string | null
  partOfSpeech: string | null
  example: string | null
}

export type Card = CardFields & {
  id: string
  deckId: string
  status: CardStatus
  dueAt: string | null
  /** Khả năng nhớ ước tính lúc này (0–1, F9); null khi chưa học */
  recallProbability: number | null
  createdAt: string
  updatedAt: string
}

export type StudyCard = CardFields & {
  id: string
  deckId: string
  status: CardStatus
  /** Khả năng nhớ ước tính lúc này (0–1, F9); null với thẻ mới */
  recallProbability: number | null
  /** Chỉ có ở danh sách "Ôn tập hôm nay" (thẻ từ nhiều deck) */
  deckTitle?: string
  deckLanguage?: string
}

export type StudyQueue = {
  deck: { id: string; title: string; language: string }
  cards: StudyCard[]
  /** Số thẻ mới còn được học hôm nay; `null` ở chế độ học tất cả */
  newRemaining: number | null
}

export type LibraryDeck = {
  id: string
  slug: string
  title: string
  description: string
  level: Level
  topic: string
  /** Mã chủ đề quan tâm (xem `INTERESTS` trong lib/onboarding.ts) */
  interests: string[]
  language: string
  cardCount: number
  /** Chỉ có ở danh sách: vài từ đầu tiên để xem nhanh */
  sampleWords?: string[]
  /** Deck của user đã sao chép từ bộ này; `null` nếu chưa thêm */
  addedDeckId: string | null
}

export type LibraryCard = CardFields & { id: string }

export type Overview = {
  deckCount: number
  totalCards: number
  learned: number
  mastered: number
  new: number
  due: number
  totalReviews: number
  reviewsToday: number
  /** Tỉ lệ lượt ôn "đã nhớ"; `null` khi chưa ôn lần nào */
  accuracy: number | null
  streakDays: number
}

export type QuizDirection = 'word_to_meaning' | 'meaning_to_word'

export type QuizQuestion = {
  cardId: string
  /** Từ (hỏi nghĩa) hoặc nghĩa (hỏi từ), tùy `direction` */
  prompt: string
  options: string[]
  answerIndex: number
  word: string
  meaning: string
  ipa: string | null
  partOfSpeech: string | null
}

export type Quiz = {
  deck: { id: string; title: string; language: string }
  direction: QuizDirection
  questions: QuizQuestion[]
}

/** Lượt AI trong ngày (`GET /v1/ai/quota`, kèm trong mọi phản hồi của `/v1/ai/*`) */
export type AiQuota = { limit: number; used: number; remaining: number }

/** Thẻ do AI tạo: đủ các trường, `partOfSpeech` nằm trong `PARTS_OF_SPEECH` */
export type AiCard = {
  word: string
  meaning: string
  ipa: string
  partOfSpeech: string
  example: string
}

/** `GET /v1/stats/timeline?days=` (F9) */
export type TimelineDay = { date: string; reviews: number; recalled: number; newCards: number }

/** `GET /v1/stats/forgetting-curve?days=` (F9): tỉ lệ nhớ theo khoảng cách từ lần ôn trước */
export type ForgettingBucket = {
  label: string
  fromDays: number
  toDays: number | null
  reviews: number
  /** null khi nhóm chưa có lượt ôn nào */
  recallRate: number | null
}
