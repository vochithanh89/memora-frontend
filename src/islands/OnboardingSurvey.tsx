import { navigate } from 'astro:transitions/client'
import { cn } from 'cn'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Baby,
  BookOpen,
  Briefcase,
  Clapperboard,
  FlaskConical,
  Gauge,
  Globe,
  GraduationCap,
  HeartPulse,
  House,
  Layers,
  Leaf,
  Luggage,
  MessagesSquare,
  Music,
  Plane,
  Quote,
  School,
  TrendingUp,
  UserRound,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { FormAlert, SubmitButton } from '@/components/form/form-parts'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import AddLibraryDeckButton from '@/islands/AddLibraryDeckButton'
import PlacementTest from '@/islands/PlacementTest'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { LEVEL_BADGE, LEVEL_NAMES } from '@/lib/levels'
import {
  AGE_GROUP_LABELS,
  DAILY_MINUTES,
  INTERESTS,
  LEARNING_GOALS,
  LEVEL_CAN_DO,
  type DailyMinutes,
  type Interest,
  type LearningGoal,
} from '@/lib/onboarding'
import {
  AGE_GROUPS,
  LEVELS,
  type AgeGroup,
  type LearnerProfile,
  type Level,
  type LibraryDeck,
} from '@/lib/types'

const AGE_ICONS: Record<AgeGroup, LucideIcon> = { kids: Baby, teens: School, adults: UserRound }

const GOAL_ICONS: Record<LearningGoal, LucideIcon> = {
  communication: MessagesSquare,
  work: Briefcase,
  exam: Award,
  study: GraduationCap,
  travel: Plane,
  entertainment: Clapperboard,
}

const INTEREST_ICONS: Record<Interest, LucideIcon> = {
  daily_life: House,
  relationships: Users,
  food: UtensilsCrossed,
  travel: Luggage,
  nature: Leaf,
  health: HeartPulse,
  work_business: TrendingUp,
  science_tech: FlaskConical,
  education: BookOpen,
  culture_entertainment: Music,
  society_environment: Globe,
  idioms: Quote,
}

const STEPS = [
  {
    title: 'Bạn thuộc nhóm tuổi nào?',
    description: 'Memora gợi ý bộ từ có chủ đề và cách dùng từ phù hợp với lứa tuổi.',
  },
  {
    title: 'Trình độ tiếng Anh hiện tại của bạn?',
    description: 'Chưa chắc thì làm bài kiểm tra ngắn bên dưới. Bạn có thể đổi lại trong Hồ sơ.',
  },
  {
    title: 'Bạn học tiếng Anh để làm gì?',
    description: 'Chọn một hoặc nhiều mục đích, và trình độ bạn muốn đạt tới.',
  },
  {
    title: 'Bạn quan tâm chủ đề nào?',
    description: 'Memora sẽ ưu tiên gợi ý bộ từ thuộc các chủ đề này.',
  },
  {
    title: 'Mỗi ngày bạn dành bao nhiêu thời gian?',
    description: 'Quyết định số từ mới mỗi ngày. Thẻ đến hạn ôn vẫn luôn được nhắc.',
  },
] as const

type Props = {
  userName: string
  currentLevel: Level | null
  /** Có khi làm lại khảo sát (từ trang Hồ sơ) */
  initial: LearnerProfile | null
  next: string
  /** Lần đầu thì được bỏ qua; làm lại thì chỉ có nút quay về */
  canSkip: boolean
}

const nextLevel = (level: Level) => LEVELS[Math.min(LEVELS.indexOf(level) + 1, LEVELS.length - 1)]!

export default function OnboardingSurvey({
  userName,
  currentLevel,
  initial,
  next,
  canSkip,
}: Props) {
  const [step, setStep] = useState(0)
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(initial?.ageGroup ?? null)
  // Đang làm bài kiểm tra trình độ (F14) thay cho việc tự chọn
  const [testing, setTesting] = useState(false)
  const [level, setLevel] = useState<Level | null>(initial?.level ?? currentLevel)
  const [targetLevel, setTargetLevel] = useState<Level | null>(initial?.targetLevel ?? null)
  const [goals, setGoals] = useState<string[]>(initial?.goals ?? [])
  const [interests, setInterests] = useState<string[]>(initial?.interests ?? [])
  const [dailyMinutes, setDailyMinutes] = useState<DailyMinutes | null>(
    (initial?.dailyMinutes as DailyMinutes | null) ?? null,
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recommended, setRecommended] = useState<LibraryDeck[] | null>(null)

  // Mục tiêu không được thấp hơn trình độ hiện tại; mặc định là bậc kế tiếp
  const target =
    level && targetLevel && LEVELS.indexOf(targetLevel) >= LEVELS.indexOf(level)
      ? targetLevel
      : level && nextLevel(level)

  const valid = [
    ageGroup !== null,
    level !== null,
    goals.length > 0 && target !== null,
    interests.length > 0,
    dailyMinutes !== null,
  ]

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

  const finish = () => navigate(next)

  const skip = async () => {
    setSubmitting(true)
    try {
      await api('/v1/me/learning-profile/skip', { method: 'POST' })
      await finish()
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!valid[step]) return
    if (step < STEPS.length - 1) {
      setStep(step + 1)
      return
    }

    setSubmitting(true)
    try {
      await api('/v1/me/learning-profile', {
        method: 'PUT',
        body: { level, targetLevel: target, goals, interests, dailyMinutes, ageGroup },
      })
      // Gợi ý lỗi thì vẫn hoàn tất, chỉ không hiện danh sách
      const recs = await api<{ items: LibraryDeck[] }>('/v1/library/recommended?limit=3').catch(
        () => ({ items: [] }),
      )
      setRecommended(recs.items)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (recommended) {
    return (
      <div className="grid gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Xong rồi, {userName}!</h1>
          <p className="mt-1 text-muted-foreground">
            {recommended.length > 0
              ? 'Dựa trên câu trả lời của bạn, đây là vài bộ từ phù hợp để bắt đầu ngay:'
              : 'Memora đã lưu lựa chọn của bạn.'}
          </p>
        </div>
        {recommended.length > 0 && (
          <ul className="grid gap-3">
            {recommended.map((deck) => (
              <RecommendedDeck key={deck.id} deck={deck} />
            ))}
          </ul>
        )}
        <Button onClick={finish} variant={recommended.length > 0 ? 'outline' : 'default'}>
          {next === '/dashboard' ? 'Vào trang chủ' : 'Tiếp tục'} <ArrowRight />
        </Button>
      </div>
    )
  }

  if (testing) {
    return (
      <PlacementTest
        onCancel={() => setTesting(false)}
        onDone={(result) => {
          setLevel(result)
          setTesting(false)
          setStep(2)
        }}
      />
    )
  }

  const { title, description } = STEPS[step]!

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-6">
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="font-medium text-muted-foreground">
            Bước {step + 1}/{STEPS.length}
          </span>
          {canSkip ? (
            <Button type="button" variant="ghost" size="sm" onClick={skip} disabled={submitting}>
              Bỏ qua
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={finish}>
              Hủy
            </Button>
          )}
        </div>
        <Progress value={((step + 1) / STEPS.length) * 100} aria-label="Tiến độ khảo sát" />
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>

      {step === 0 && (
        <fieldset className="grid gap-2">
          <legend className="sr-only">Nhóm tuổi</legend>
          {AGE_GROUPS.map((group) => {
            const Icon = AGE_ICONS[group]
            return (
              <Choice
                key={group}
                type="radio"
                name="ageGroup"
                checked={ageGroup === group}
                onChange={() => setAgeGroup(group)}
              >
                <Icon className="size-5 shrink-0 text-primary" />
                <span className="grid">
                  <span className="font-medium">{AGE_GROUP_LABELS[group].label}</span>
                  <span className="text-sm text-muted-foreground">
                    {AGE_GROUP_LABELS[group].hint}
                  </span>
                </span>
              </Choice>
            )
          })}
        </fieldset>
      )}

      {step === 1 && (
        <fieldset className="grid gap-2">
          <legend className="sr-only">Trình độ hiện tại</legend>
          <button
            type="button"
            onClick={() => setTesting(true)}
            className="flex items-center gap-3 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-4 py-3 text-left transition-colors outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Gauge className="size-5 shrink-0 text-primary" />
            <span className="grid flex-1">
              <span className="font-medium">Không chắc? Làm bài kiểm tra trình độ</span>
              <span className="text-sm text-muted-foreground">
                3–5 phút, Memora tự xác định trình độ cho bạn
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-primary" />
          </button>
          {LEVELS.map((l) => (
            <Choice
              key={l}
              type="radio"
              name="level"
              checked={level === l}
              onChange={() => setLevel(l)}
            >
              <span
                className={cn(
                  'grid h-7 w-9 shrink-0 place-items-center rounded-md text-xs font-bold',
                  LEVEL_BADGE[l],
                )}
              >
                {l}
              </span>
              <span className="grid">
                <span className="font-medium">{LEVEL_NAMES[l]}</span>
                <span className="text-sm text-muted-foreground">{LEVEL_CAN_DO[l]}</span>
              </span>
            </Choice>
          ))}
        </fieldset>
      )}

      {step === 2 && (
        <>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Mục đích học</legend>
            {(Object.keys(LEARNING_GOALS) as LearningGoal[]).map((goal) => {
              const Icon = GOAL_ICONS[goal]
              return (
                <Choice
                  key={goal}
                  type="checkbox"
                  name="goals"
                  checked={goals.includes(goal)}
                  onChange={() => setGoals(toggle(goals, goal))}
                >
                  <Icon className="size-5 shrink-0 text-primary" />
                  <span className="font-medium">{LEARNING_GOALS[goal]}</span>
                </Choice>
              )
            })}
          </fieldset>
          {level && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 font-medium">Trình độ bạn muốn đạt</legend>
              <div className="flex flex-wrap gap-2">
                {LEVELS.slice(LEVELS.indexOf(level)).map((l) => (
                  <Choice
                    key={l}
                    type="radio"
                    name="targetLevel"
                    checked={target === l}
                    onChange={() => setTargetLevel(l)}
                    className="px-4 py-2"
                  >
                    <span className="font-semibold">{l}</span>
                    <span className="text-sm text-muted-foreground">{LEVEL_NAMES[l]}</span>
                  </Choice>
                ))}
              </div>
            </fieldset>
          )}
        </>
      )}

      {step === 3 && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Chủ đề quan tâm</legend>
          {(Object.keys(INTERESTS) as Interest[]).map((interest) => {
            const Icon = INTEREST_ICONS[interest]
            return (
              <Choice
                key={interest}
                type="checkbox"
                name="interests"
                checked={interests.includes(interest)}
                onChange={() => setInterests(toggle(interests, interest))}
                className="rounded-full px-3.5 py-2"
              >
                <Icon className="size-4 shrink-0 text-primary" />
                <span className="text-sm font-medium">{INTERESTS[interest]}</span>
              </Choice>
            )
          })}
        </fieldset>
      )}

      {step === 4 && (
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Thời gian học mỗi ngày</legend>
          {DAILY_MINUTES.map(({ minutes, label, hint }) => (
            <Choice
              key={minutes}
              type="radio"
              name="dailyMinutes"
              checked={dailyMinutes === minutes}
              onChange={() => setDailyMinutes(minutes)}
            >
              <span className="w-14 shrink-0 text-2xl font-bold text-primary tabular-nums">
                {minutes}′
              </span>
              <span className="grid">
                <span className="font-medium">{label}</span>
                <span className="text-sm text-muted-foreground">{hint}</span>
              </span>
            </Choice>
          ))}
        </fieldset>
      )}

      <FormAlert message={error} />

      <div className="flex gap-3">
        {step > 0 && (
          <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
            <ArrowLeft /> Quay lại
          </Button>
        )}
        <SubmitButton submitting={submitting} disabled={!valid[step]} className="flex-1">
          {step < STEPS.length - 1 ? (
            <>
              Tiếp tục <ArrowRight />
            </>
          ) : (
            'Hoàn tất'
          )}
        </SubmitButton>
      </div>
    </form>
  )
}

/** Ô lựa chọn dạng thẻ: input thật (radio / checkbox) ẩn đi, cả thẻ là label. */
function Choice({
  type,
  name,
  checked,
  onChange,
  className,
  children,
}: {
  type: 'radio' | 'checkbox'
  name: string
  checked: boolean
  onChange: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:bg-muted/60',
        'has-checked:border-primary has-checked:bg-primary/5 has-checked:ring-1 has-checked:ring-primary',
        'has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
        className,
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  )
}

function RecommendedDeck({ deck }: { deck: LibraryDeck }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold', LEVEL_BADGE[deck.level])}>
            {deck.level}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Layers className="size-3.5" />
            {deck.cardCount} từ · {deck.topic}
          </span>
        </div>
        <p className="font-semibold">{deck.title}</p>
        {deck.sampleWords && deck.sampleWords.length > 0 && (
          <p className="truncate text-sm text-muted-foreground">{deck.sampleWords.join(', ')}, …</p>
        )}
      </div>
      <AddLibraryDeckButton size="sm" libraryDeckId={deck.id} title={deck.title}>
        Thêm & học
      </AddLibraryDeckButton>
    </li>
  )
}
