import { Play } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { SelectField } from '@/components/form/select-field'
import { Slider } from '@/components/ui/slider'
import {
  canSpeak,
  DEFAULT_VOICE_SETTINGS,
  englishVoices,
  loadVoiceSettings,
  RATE_RANGE,
  saveVoiceSettings,
  speak,
  voiceGender,
  voiceLabel,
  type VoiceGender,
  type VoiceSettings as Settings,
} from '@/lib/tts'
import { useHydrated } from '@/lib/use-hydrated'

const GENDER_LABEL: Record<VoiceGender, string> = { female: 'Nữ', male: 'Nam' }

const GROUPS = [
  { label: 'Anh - Mỹ', match: (lang: string) => lang === 'en-us' },
  { label: 'Anh - Anh', match: (lang: string) => lang === 'en-gb' },
  { label: 'Tiếng Anh khác', match: (lang: string) => lang !== 'en-us' && lang !== 'en-gb' },
]

type Filter = 'all' | VoiceGender

type Props = {
  /** Câu đọc khi bấm "Nghe thử" (màn học truyền vào từ đang học) */
  sample?: string
  /** Ngôn ngữ của câu nghe thử, giống `deck.language` */
  sampleLang?: string
}

/**
 * Danh sách giọng nạp bất đồng bộ: Chrome trả rỗng lần đầu rồi mới bắn `voiceschanged`.
 * Chỉ đọc sau khi hydrate (`null` = chưa biết) để không lệch với HTML render trên server.
 */
function useEnglishVoices() {
  const hydrated = useHydrated()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!canSpeak()) return
    const onChange = () => setVersion((v) => v + 1)
    window.speechSynthesis.addEventListener('voiceschanged', onChange)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onChange)
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` báo danh sách giọng đã đổi
  return useMemo(() => (hydrated ? englishVoices() : null), [hydrated, version])
}

/**
 * Chọn giọng đọc, tốc độ và nghe thử. Lưu ngay vào localStorage (theo thiết bị), dùng chung cho
 * trang Hồ sơ và nút giọng đọc trên màn học.
 */
export default function VoiceSettings({
  sample = 'You are learning English on Memora.',
  sampleLang = 'en',
}: Props) {
  const voices = useEnglishVoices()
  // Đọc localStorage sau khi hydrate để không lệch với HTML render trên server
  const hydrated = useHydrated()
  const [changed, setChanged] = useState<Settings | null>(null)
  const settings = changed ?? (hydrated ? loadVoiceSettings() : DEFAULT_VOICE_SETTINGS)
  const [filter, setFilter] = useState<Filter>('all')

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch }
    setChanged(next)
    saveVoiceSettings(next)
  }

  const selected = voices?.find((v) => v.voiceURI === settings.voiceURI)
  const groups = useMemo(() => {
    const visible = (voices ?? []).filter(
      (v) => filter === 'all' || voiceGender(v) === filter || v.voiceURI === settings.voiceURI,
    )
    return GROUPS.map((g) => ({
      label: g.label,
      voices: visible.filter((v) => g.match(v.lang.toLowerCase())),
    })).filter((g) => g.voices.length > 0)
  }, [voices, filter, settings.voiceURI])

  if (voices === null) {
    return <p className="text-sm text-muted-foreground">Đang tải danh sách giọng đọc…</p>
  }
  if (voices.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Thiết bị này chưa có giọng đọc tiếng Anh. Trên Windows: Cài đặt → Thời gian & ngôn ngữ →
        Giọng nói → thêm giọng tiếng Anh. Trên Android: Cài đặt → Chuyển văn bản thành lời nói → tải
        dữ liệu tiếng Anh. Hoặc dùng Microsoft Edge (có sẵn giọng tự nhiên).
      </p>
    )
  }

  return (
    <div className="grid gap-5">
      <Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel htmlFor="voice">Giọng đọc</FieldLabel>
          <div className="flex gap-1" role="group" aria-label="Lọc giọng theo giới tính">
            {(['all', 'female', 'male'] as const).map((key) => (
              <Button
                key={key}
                type="button"
                size="xs"
                variant={filter === key ? 'secondary' : 'ghost'}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {key === 'all' ? 'Tất cả' : GENDER_LABEL[key]}
              </Button>
            ))}
          </div>
        </div>
        <SelectField
          id="voice"
          value={selected ? selected.voiceURI : ''}
          onValueChange={(uri) => update({ voiceURI: uri || null })}
          emptyLabel="Tự động (theo bộ từ)"
          groups={groups.map((group) => ({
            label: group.label,
            options: group.voices.map((v) => {
              const gender = voiceGender(v)
              return {
                value: v.voiceURI,
                label: `${voiceLabel(v)}${gender ? ` · ${GENDER_LABEL[gender]}` : ''}${v.localService ? '' : ' · cần mạng'}`,
              }
            }),
          }))}
        />
        <FieldDescription>
          Bộ từ đặt giọng Anh-Anh hoặc Anh-Mỹ thì vẫn đọc đúng giọng đó nếu giọng bạn chọn khác
          vùng.
        </FieldDescription>
      </Field>

      <Field>
        <div className="flex items-center justify-between">
          <FieldLabel>Tốc độ đọc</FieldLabel>
          <span className="text-sm text-muted-foreground tabular-nums">
            {settings.rate.toFixed(2)}×
          </span>
        </div>
        <Slider
          min={RATE_RANGE.min}
          max={RATE_RANGE.max}
          step={RATE_RANGE.step}
          value={[settings.rate]}
          onValueChange={([rate]) => update({ rate: rate ?? DEFAULT_VOICE_SETTINGS.rate })}
          className="py-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Chậm</span>
          <span>Nhanh</span>
        </div>
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={() => speak(sample, sampleLang, settings)}>
          <Play /> Nghe thử
        </Button>
        <span className="text-xs text-muted-foreground">
          Tự lưu, chỉ áp dụng trên thiết bị này.
        </span>
      </div>
    </div>
  )
}
