import { cn } from 'cn'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import type { ForgettingBucket, TimelineDay } from '@/lib/types'

// Biểu đồ tiến độ (F9), vẽ bằng SVG / HTML thuần. Quy ước (skill dataviz):
// - Màu: "Đã nhớ" = primary (xanh), "Chưa nhớ" = warning (cam) — cặp màu đã kiểm tra đủ tương phản
//   và phân biệt được với người mù màu. Chữ luôn dùng màu chữ, không dùng màu của series.
// - Cột ≤ 24px, đầu cột bo 4px, khe 2px giữa các đoạn; đường 2px; lưới 1px nét liền, nhạt.
// - Tooltip chỉ bổ sung: mọi số liệu đều xem được ở bảng số liệu.

const RANGES = [7, 30, 90] as const
type Range = (typeof RANGES)[number]

const PLOT_HEIGHT = 200
const MARGIN = { top: 12, right: 12, bottom: 24, left: 32 }

const pct = (v: number) => `${Math.round(v * 100)}%`
const shortDate = (iso: string) => {
  const [, m, d] = iso.split('-')
  return `${Number(d)}/${Number(m)}`
}

/** Bề rộng khung chứa, cập nhật khi đổi kích thước (biểu đồ co theo màn hình) */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Mốc trục y tròn số: 1, 2, 5 × 10ⁿ, tối thiểu 4 */
function niceMax(value: number) {
  if (value <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 5, 10]) if (value <= step * pow) return step * pow
  return 10 * pow
}

/** Hình chữ nhật bo tròn 2 góc trên (đầu cột), góc dưới vuông (chân cột) */
function topRoundedRect(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h))
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}

export default function ProgressCharts() {
  const [range, setRange] = useState<Range>(30)
  const [timeline, setTimeline] = useState<TimelineDay[] | null>(null)
  const [curve, setCurve] = useState<ForgettingBucket[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [showTable, setShowTable] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      api<{ days: TimelineDay[] }>(`/v1/stats/timeline?days=${range}`),
      api<{ buckets: ForgettingBucket[] }>(`/v1/stats/forgetting-curve?days=${range}`),
    ])
      .then(([t, c]) => {
        if (cancelled) return
        setTimeline(t.days)
        setCurve(c.buckets)
        setError(false)
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [range])

  // Bật trạng thái đang tải ngay khi đổi khoảng thời gian (effect bên trên sẽ tải lại)
  const selectRange = (r: Range) => {
    if (r === range) return
    setLoading(true)
    setRange(r)
  }

  const totalReviews = timeline?.reduce((n, d) => n + d.reviews, 0) ?? 0

  return (
    <section className="grid gap-4" aria-labelledby="progress-charts-title">
      {/* Bộ lọc: một hàng phía trên, áp dụng cho mọi biểu đồ bên dưới */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="progress-charts-title" className="font-semibold">
          Biểu đồ học tập
        </h2>
        <div className="flex gap-1" role="group" aria-label="Khoảng thời gian">
          {RANGES.map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? 'secondary' : 'ghost'}
              aria-pressed={range === r}
              onClick={() => selectRange(r)}
            >
              {r} ngày
            </Button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
          Không tải được số liệu biểu đồ. Thử tải lại trang.
        </p>
      ) : !timeline || !curve ? (
        <div className="h-72 animate-pulse rounded-xl border bg-muted/40" aria-busy="true" />
      ) : totalReviews === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Chưa có lượt ôn nào trong {range} ngày qua. Học vài thẻ để thấy biểu đồ tiến độ.
        </p>
      ) : (
        // Đang tải lại: giữ biểu đồ cũ, làm mờ (không nháy khung rỗng)
        <div className={cn('grid gap-4 transition-opacity', loading && 'opacity-50')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Lượt ôn mỗi ngày"
              subtitle={`${totalReviews} lượt trong ${range} ngày`}
            >
              <ReviewsChart days={timeline} />
            </ChartCard>
            <ChartCard title="Tỉ lệ nhớ đúng mỗi ngày" subtitle="Chỉ tính những ngày có ôn tập">
              <AccuracyChart days={timeline} />
            </ChartCard>
          </div>
          <ChartCard
            title="Đường cong quên của bạn"
            subtitle="Tỉ lệ nhớ đúng theo thời gian kể từ lần ôn trước (không tính trắc nghiệm)"
          >
            <ForgettingCurve buckets={curve} />
          </ChartCard>

          <div>
            <Button variant="ghost" size="sm" onClick={() => setShowTable((v) => !v)}>
              {showTable ? 'Ẩn bảng số liệu' : 'Xem bảng số liệu'}
            </Button>
            {showTable && <DataTables days={timeline} buckets={curve} />}
          </div>
        </div>
      )}
    </section>
  )
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <figure className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <figcaption className="mb-3">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </figcaption>
      {children}
    </figure>
  )
}

function Tooltip({ x, children }: { x: number; children: ReactNode }) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 min-w-32 -translate-x-1/2 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
      style={{ left: x }}
    >
      {children}
    </div>
  )
}

/** Hàng trong tooltip: giá trị đậm đứng trước, tên series nhạt, khóa bằng đoạn kẻ màu */
function TooltipRow({ color, value, label }: { color: string; value: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn('h-0.5 w-3 rounded-full', color)} aria-hidden />
      <span className="font-semibold text-foreground tabular-nums">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  )
}

function Legend({ items }: { items: { label: string; swatch: string }[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className={cn('size-2.5 rounded-sm', item.swatch)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** Trục y + lưới ngang mảnh; trả về hàm đổi giá trị sang toạ độ y */
function YAxis({
  width,
  max,
  format,
}: {
  width: number
  max: number
  format: (v: number) => string
}) {
  const ticks = [0, max / 2, max]
  const y = (v: number) => MARGIN.top + PLOT_HEIGHT - (v / max) * PLOT_HEIGHT
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={MARGIN.left}
            x2={width - MARGIN.right}
            y1={y(t)}
            y2={y(t)}
            className="stroke-border"
            strokeWidth={1}
          />
          <text
            x={MARGIN.left - 6}
            y={y(t)}
            dy="0.32em"
            textAnchor="end"
            className="fill-muted-foreground text-[10px] tabular-nums"
          >
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  )
}

/** Nhãn trục x: khoảng 5 mốc ngày, luôn có ngày đầu và cuối */
function XLabels({ days, x }: { days: TimelineDay[]; x: (i: number) => number }) {
  const step = Math.max(1, Math.ceil(days.length / 5))
  const idx = days.map((_, i) => i).filter((i) => i % step === 0 || i === days.length - 1)
  // Bỏ mốc sát ngày cuối để nhãn không đè nhau
  const shown = idx.filter((i, k) => k === idx.length - 1 || days.length - 1 - i >= step / 2)
  return (
    <g>
      {shown.map((i) => (
        <text
          key={i}
          x={x(i)}
          y={MARGIN.top + PLOT_HEIGHT + 16}
          textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}
          className="fill-muted-foreground text-[10px] tabular-nums"
        >
          {shortDate(days[i]!.date)}
        </text>
      ))}
    </g>
  )
}

// --- 1. Lượt ôn mỗi ngày: cột chồng Đã nhớ / Chưa nhớ ---

function ReviewsChart({ days }: { days: TimelineDay[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...days.map((d) => d.reviews)))
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const band = plotW / days.length
  const barW = Math.max(2, Math.min(24, band * 0.7))
  const center = (i: number) => MARGIN.left + band * (i + 0.5)
  const h = (v: number) => (v / max) * PLOT_HEIGHT
  const baseline = MARGIN.top + PLOT_HEIGHT
  const GAP = 2

  return (
    <div>
      <Legend
        items={[
          { label: 'Đã nhớ', swatch: 'bg-primary' },
          { label: 'Chưa nhớ', swatch: 'bg-warning' },
        ]}
      />
      <div ref={ref} className="relative" onPointerLeave={() => setHover(null)}>
        {width > 0 && (
          <svg
            width={width}
            height={MARGIN.top + PLOT_HEIGHT + MARGIN.bottom}
            role="img"
            aria-label="Biểu đồ cột số lượt ôn mỗi ngày, chia theo đã nhớ và chưa nhớ"
          >
            <YAxis width={width} max={max} format={(v) => String(v)} />
            {days.map((d, i) => {
              const forgotten = d.reviews - d.recalled
              const hRecalled = h(d.recalled)
              const hForgotten = h(forgotten)
              const x = center(i) - barW / 2
              const both = d.recalled > 0 && forgotten > 0
              return (
                <g key={d.date} opacity={hover === null || hover === i ? 1 : 0.55}>
                  {d.recalled > 0 && (
                    <path
                      d={topRoundedRect(
                        x,
                        baseline - hRecalled,
                        barW,
                        hRecalled,
                        forgotten > 0 ? 0 : 4,
                      )}
                      className="fill-primary"
                    />
                  )}
                  {forgotten > 0 && (
                    <path
                      d={topRoundedRect(
                        x,
                        baseline - hRecalled - hForgotten,
                        barW,
                        Math.max(0, hForgotten - (both ? GAP : 0)),
                        4,
                      )}
                      className="fill-warning"
                    />
                  )}
                </g>
              )
            })}
            <XLabels days={days} x={center} />
            {/* Vùng bắt chuột: cả cột (to hơn phần đã tô) */}
            {days.map((d, i) => (
              <rect
                key={d.date}
                x={MARGIN.left + band * i}
                y={MARGIN.top}
                width={band}
                height={PLOT_HEIGHT}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
              />
            ))}
          </svg>
        )}
        {hover !== null && days[hover] && (
          <Tooltip x={Math.min(Math.max(center(hover), 70), width - 70)}>
            <p className="mb-1 font-medium">{shortDate(days[hover].date)}</p>
            <TooltipRow color="bg-primary" value={String(days[hover].recalled)} label="đã nhớ" />
            <TooltipRow
              color="bg-warning"
              value={String(days[hover].reviews - days[hover].recalled)}
              label="chưa nhớ"
            />
            <p className="mt-1 text-muted-foreground">
              {days[hover].newCards > 0
                ? `Trong đó ${days[hover].newCards} từ mới`
                : 'Không có từ mới'}
            </p>
          </Tooltip>
        )}
      </div>
    </div>
  )
}

// --- 2. Tỉ lệ nhớ đúng mỗi ngày: một đường ---

function AccuracyChart({ days }: { days: TimelineDay[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const step = days.length > 1 ? plotW / (days.length - 1) : 0
  const x = (i: number) => MARGIN.left + step * i
  const y = (v: number) => MARGIN.top + PLOT_HEIGHT - v * PLOT_HEIGHT
  // Ngày không ôn không có tỉ lệ (khác 0%): bỏ qua, đường nối giữa các ngày có ôn
  const points = useMemo(
    () =>
      days
        .map((d, i) => ({ i, d, rate: d.reviews > 0 ? d.recalled / d.reviews : null }))
        .filter((p): p is { i: number; d: TimelineDay; rate: number } => p.rate !== null),
    [days],
  )
  const path = points.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(p.i)},${y(p.rate)}`).join(' ')
  const last = points.at(-1)
  const hovered = hover === null ? null : points.find((p) => p.i === hover)

  // Con trỏ ở đâu cũng bám vào ngày có số liệu gần nhất
  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    let best = points[0]
    for (const p of points)
      if (Math.abs(x(p.i) - MARGIN.left - px) < Math.abs(x(best!.i) - MARGIN.left - px)) best = p
    setHover(best?.i ?? null)
  }

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg
          width={width}
          height={MARGIN.top + PLOT_HEIGHT + MARGIN.bottom}
          role="img"
          aria-label="Biểu đồ đường tỉ lệ nhớ đúng mỗi ngày"
        >
          <YAxis width={width} max={1} format={pct} />
          {hovered && (
            <line
              x1={x(hovered.i)}
              x2={x(hovered.i)}
              y1={MARGIN.top}
              y2={MARGIN.top + PLOT_HEIGHT}
              className="stroke-muted-foreground/40"
              strokeWidth={1}
            />
          )}
          <path
            d={path}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Điểm có vòng màu nền để nổi trên đường */}
          {points.length <= 31 &&
            points.map((p) => (
              <circle
                key={p.i}
                cx={x(p.i)}
                cy={y(p.rate)}
                r={hover === p.i ? 5 : 4}
                className="fill-primary stroke-card"
                strokeWidth={2}
              />
            ))}
          {/* Nhãn trực tiếp: chỉ giá trị mới nhất */}
          {last && (
            <text
              x={Math.min(x(last.i), width - MARGIN.right)}
              y={y(last.rate) - 10}
              textAnchor="end"
              className="fill-foreground text-[11px] font-semibold tabular-nums"
            >
              {pct(last.rate)}
            </text>
          )}
          <XLabels days={days} x={x} />
          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={plotW}
            height={PLOT_HEIGHT}
            fill="transparent"
            onPointerMove={onMove}
          />
        </svg>
      )}
      {hovered && (
        <Tooltip x={Math.min(Math.max(x(hovered.i), 70), width - 70)}>
          <p className="mb-1 font-medium">{shortDate(hovered.d.date)}</p>
          <TooltipRow color="bg-primary" value={pct(hovered.rate)} label="nhớ đúng" />
          <p className="mt-1 text-muted-foreground">
            {hovered.d.recalled}/{hovered.d.reviews} lượt
          </p>
        </Tooltip>
      )}
    </div>
  )
}

// --- 3. Đường cong quên: cột ngang theo khoảng thời gian (nhãn dài vẫn đọc được trên mobile) ---

function ForgettingCurve({ buckets }: { buckets: ForgettingBucket[] }) {
  return (
    <ul className="grid gap-2.5">
      {buckets.map((b) => (
        <li key={b.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
          <span className="text-muted-foreground">Sau {b.label.toLowerCase()}</span>
          <span className="relative h-3 overflow-hidden rounded-r bg-muted/60">
            {b.recallRate !== null && (
              <span
                className="absolute inset-y-0 left-0 rounded-r bg-primary"
                style={{ width: `${Math.max(b.recallRate * 100, 1)}%` }}
              />
            )}
          </span>
          <span className="w-24 text-right tabular-nums">
            {b.recallRate === null ? (
              <span className="text-muted-foreground">chưa có</span>
            ) : (
              <>
                <span className="font-semibold">{pct(b.recallRate)}</span>
                <span className="text-xs text-muted-foreground"> · {b.reviews} lượt</span>
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

// --- Bảng số liệu (xem không cần biểu đồ / tooltip) ---

function DataTables({ days, buckets }: { days: TimelineDay[]; buckets: ForgettingBucket[] }) {
  const studied = [...days].reverse().filter((d) => d.reviews > 0)
  return (
    <div className="mt-3 grid gap-4 lg:grid-cols-2">
      <table className="w-full text-sm">
        <caption className="mb-2 text-left font-medium">Lượt ôn theo ngày</caption>
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">
            <th className="py-1.5 font-medium">Ngày</th>
            <th className="py-1.5 text-right font-medium">Lượt ôn</th>
            <th className="py-1.5 text-right font-medium">Đã nhớ</th>
            <th className="py-1.5 text-right font-medium">Từ mới</th>
            <th className="py-1.5 text-right font-medium">Tỉ lệ</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {studied.map((d) => (
            <tr key={d.date} className="border-b last:border-0">
              <td className="py-1.5">{shortDate(d.date)}</td>
              <td className="py-1.5 text-right">{d.reviews}</td>
              <td className="py-1.5 text-right">{d.recalled}</td>
              <td className="py-1.5 text-right">{d.newCards}</td>
              <td className="py-1.5 text-right">{pct(d.recalled / d.reviews)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="w-full text-sm">
        <caption className="mb-2 text-left font-medium">Đường cong quên</caption>
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">
            <th className="py-1.5 font-medium">Thời gian từ lần ôn trước</th>
            <th className="py-1.5 text-right font-medium">Lượt ôn</th>
            <th className="py-1.5 text-right font-medium">Nhớ đúng</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {buckets.map((b) => (
            <tr key={b.label} className="border-b last:border-0">
              <td className="py-1.5">{b.label}</td>
              <td className="py-1.5 text-right">{b.reviews}</td>
              <td className="py-1.5 text-right">
                {b.recallRate === null ? '—' : pct(b.recallRate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
