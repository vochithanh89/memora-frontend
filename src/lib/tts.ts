// Phát âm bằng Web Speech API của trình duyệt (miễn phí, không cần backend).

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Chọn giọng khớp mã ngôn ngữ của deck (vd `en`, `en-GB`); ưu tiên giọng mặc định / cục bộ. */
function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  const exact = voices.filter((v) => v.lang.toLowerCase() === lang.toLowerCase())
  const sameLanguage = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(lang.split('-')[0]!.toLowerCase()),
  )
  const pool = exact.length > 0 ? exact : sameLanguage
  return pool.find((v) => v.default) ?? pool.find((v) => v.localService) ?? pool[0]
}

export function speak(text: string, lang = 'en') {
  if (!canSpeak() || !text.trim()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  // Tiếng Anh không có vùng → mặc định giọng Mỹ
  utterance.lang = lang.includes('-') ? lang : lang === 'en' ? 'en-US' : lang
  const voice = pickVoice(utterance.lang)
  if (voice) utterance.voice = voice
  utterance.rate = 0.9
  synth.speak(utterance)
}
