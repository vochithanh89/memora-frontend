// Phát âm bằng Web Speech API của trình duyệt (miễn phí, không cần backend).
// Danh sách giọng do trình duyệt / hệ điều hành cung cấp nên khác nhau giữa các máy: lựa chọn giọng
// và tốc độ được lưu trong localStorage (theo thiết bị), không lưu vào tài khoản.

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export type VoiceSettings = {
  /** `SpeechSynthesisVoice.voiceURI`; `null` = tự chọn theo ngôn ngữ của bộ từ */
  voiceURI: string | null
  rate: number
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = { voiceURI: null, rate: 0.9 }
export const RATE_RANGE = { min: 0.6, max: 1.3, step: 0.05 }
const STORAGE_KEY = 'memora:voice'

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<VoiceSettings>
    const rate = Number(raw?.rate)
    return {
      voiceURI: typeof raw?.voiceURI === 'string' ? raw.voiceURI : null,
      rate: rate >= RATE_RANGE.min && rate <= RATE_RANGE.max ? rate : DEFAULT_VOICE_SETTINGS.rate,
    }
  } catch {
    // Chưa lưu, dữ liệu hỏng hoặc trình duyệt chặn localStorage
    return DEFAULT_VOICE_SETTINGS
  }
}

export function saveVoiceSettings(settings: VoiceSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Chế độ ẩn danh / bị chặn: vẫn dùng được trong phiên hiện tại qua tham số của speak()
  }
}

/** Các giọng tiếng Anh có trên thiết bị (có thể rỗng khi trình duyệt chưa nạp xong). */
export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return []
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
}

// Web Speech API không cho biết giới tính của giọng: đoán theo tên các giọng phổ biến
// (Edge / Windows, Chrome, Apple). Không có trong danh sách thì không gắn nhãn.
const FEMALE_NAMES = new Set(
  'female aria jenny ana michelle sonia libby maisie zira samantha karen moira tessa fiona victoria susan serena kate emma ava allison nicky hazel catherine natasha clara sara jane nancy amber ashley cora elizabeth monica heather linda joanna salli kimberly ivy kendra amy olivia emily neerja leah molly'.split(
    ' ',
  ),
)
const MALE_NAMES = new Set(
  'male guy christopher eric roger steffan ryan thomas david mark george daniel alex fred oliver arthur aaron rishi james brian matthew justin joey andrew brandon davis jason tony liam william prabhat luke'.split(
    ' ',
  ),
)

export type VoiceGender = 'female' | 'male'

export function voiceGender(voice: SpeechSynthesisVoice): VoiceGender | null {
  const name = voice.name.toLowerCase()
  // Giọng mặc định của Chrome không có tên người
  if (name === 'google us english') return 'female'
  const words = name.split(/[^a-z]+/)
  // Kiểm tra "female" trước vì chuỗi này chứa "male"
  if (words.some((w) => FEMALE_NAMES.has(w))) return 'female'
  if (words.some((w) => MALE_NAMES.has(w))) return 'male'
  return null
}

/** Tên gọn để hiển thị: bỏ tiền tố "Microsoft" và đuôi "- English (…)". */
export const voiceLabel = (voice: SpeechSynthesisVoice) =>
  voice.name.replace(/^Microsoft\s+/, '').replace(/\s*-\s*English.*$/, '')

/**
 * Giọng dùng cho `lang`. Giọng người dùng chọn được ưu tiên nếu hợp với bộ từ: bộ từ ghi rõ vùng
 * (vd `en-GB`) thì giọng phải cùng vùng, để giữ đúng giọng Anh-Anh / Anh-Mỹ của bộ từ.
 */
function pickVoice(lang: string, preferredURI: string | null): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  const base = lang.split('-')[0]!.toLowerCase()
  const hasRegion = lang.includes('-')

  const preferred = preferredURI ? voices.find((v) => v.voiceURI === preferredURI) : undefined
  if (preferred) {
    const voiceLang = preferred.lang.toLowerCase()
    const fits = hasRegion ? voiceLang === lang.toLowerCase() : voiceLang.startsWith(base)
    if (fits) return preferred
  }

  // Tiếng Anh không ghi vùng → mặc định giọng Mỹ
  const target = hasRegion ? lang : base === 'en' ? 'en-US' : lang
  const exact = voices.filter((v) => v.lang.toLowerCase() === target.toLowerCase())
  const sameLanguage = voices.filter((v) => v.lang.toLowerCase().startsWith(base))
  const pool = exact.length > 0 ? exact : sameLanguage
  return pool.find((v) => v.default) ?? pool.find((v) => v.localService) ?? pool[0]
}

/**
 * Đọc `text`. `settings` mặc định lấy từ thiết lập đã lưu; màn chỉnh giọng truyền vào giá trị
 * đang chọn để nghe thử trước khi lưu.
 */
export function speak(text: string, lang = 'en', settings: VoiceSettings = loadVoiceSettings()) {
  if (!canSpeak() || !text.trim()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = pickVoice(lang, settings.voiceURI)
  utterance.lang = voice?.lang ?? (lang.includes('-') ? lang : lang === 'en' ? 'en-US' : lang)
  if (voice) utterance.voice = voice
  utterance.rate = settings.rate
  synth.speak(utterance)
}
