import { CircleAlert, CopyX, FileUp, Upload } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form/form-parts'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import type { CardFields } from '@/lib/types'

type ImportRow = { line: number; card: Partial<CardFields>; error?: string; duplicate?: boolean }
type ImportResult = { rows: ImportRow[]; valid: number; created: number; maxRows: number }

const SAMPLE = `word,meaning,ipa,pos,example
abandon,từ bỏ,/əˈbæn.dən/,verb,They had to abandon the car.
benefit,lợi ích,/ˈben.ɪ.fɪt/,noun,"Exercise has many benefits, both physical and mental."`

const MAX_BYTES = 1_000_000

const FIELD_LABELS: Record<string, string> = {
  word: 'Từ',
  meaning: 'Nghĩa',
  ipa: 'Phiên âm',
  partOfSpeech: 'Loại từ',
  example: 'Ví dụ',
}

/** API trả lỗi dạng `<field>: <message tiếng Anh của zod>`; đổi sang tiếng Việt để hiển thị. */
function rowErrorMessage(error: string) {
  const [field = '', ...rest] = error.split(': ')
  const message = rest.join(': ')
  const label = FIELD_LABELS[field] ?? field
  if (/required/i.test(message)) return `Thiếu ${label.toLowerCase()}`
  if (/too big|too long|<=/i.test(message)) return `${label} quá dài`
  return `${label}: không hợp lệ`
}

export default function CardImport({ deckId }: { deckId: string }) {
  const [csv, setCsv] = useState('')
  const [preview, setPreview] = useState<ImportResult | null>(null)
  const [pending, setPending] = useState<'preview' | 'import' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (dryRun: boolean) => {
    setError(null)
    setPending(dryRun ? 'preview' : 'import')
    try {
      const result = await api<ImportResult>(`/v1/decks/${deckId}/cards/import`, {
        method: 'POST',
        body: { csv, dryRun },
      })
      if (dryRun) {
        setPreview(result)
      } else {
        toast.success(`Đã thêm ${result.created} từ vào bộ`)
        window.location.assign(`/decks/${deckId}`)
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(null)
    }
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_BYTES) {
      setError('File quá lớn (tối đa 1 MB).')
      return
    }
    setCsv(await file.text())
    setPreview(null)
  }

  const errors = preview?.rows.filter((r) => r.error).length ?? 0
  const duplicates = preview?.rows.filter((r) => r.duplicate).length ?? 0

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium">1. Chọn file hoặc dán dữ liệu</p>
            <p className="text-sm text-muted-foreground">
              File CSV, hoặc copy các cột từ Excel / Google Sheets rồi dán vào ô bên dưới.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCsv(SAMPLE)
                setPreview(null)
              }}
            >
              Dùng dữ liệu mẫu
            </Button>
            <Button variant="outline" size="sm" asChild>
              <label className="cursor-pointer">
                <FileUp /> Chọn file .csv
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv"
                  className="sr-only"
                  onChange={onFile}
                />
              </label>
            </Button>
          </div>
        </div>
        <Textarea
          value={csv}
          onChange={(e) => {
            setCsv(e.target.value)
            setPreview(null)
          }}
          rows={8}
          placeholder={SAMPLE}
          className="font-mono text-sm"
          aria-label="Dữ liệu CSV"
        />
        <p className="text-sm text-muted-foreground">
          Cột theo thứ tự: <b>từ, nghĩa</b>, phiên âm, loại từ, ví dụ — hoặc có dòng tiêu đề (word,
          meaning, ipa, pos, example). Tối đa 2.000 dòng.
        </p>
        <FormAlert message={error} />
        <Button onClick={() => run(true)} disabled={!csv.trim() || pending !== null}>
          {pending === 'preview' && <Spinner />} Xem trước
        </Button>
      </div>

      {preview && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">2. Kiểm tra và nhập</p>
              <p className="text-sm text-muted-foreground">
                <b className="text-foreground">{preview.valid}</b> dòng hợp lệ
                {errors > 0 && <> · {errors} dòng lỗi</>}
                {duplicates > 0 && <> · {duplicates} từ trùng</>} — dòng lỗi và từ trùng sẽ được bỏ
                qua.
              </p>
            </div>
            <Button onClick={() => run(false)} disabled={preview.valid === 0 || pending !== null}>
              {pending === 'import' ? <Spinner /> : <Upload />} Nhập {preview.valid} từ
            </Button>
          </div>

          <div className="max-h-112 overflow-auto rounded-xl border">
            <Table>
              <TableHeader className="sticky top-0 bg-background">
                <TableRow>
                  <TableHead className="w-16">Dòng</TableHead>
                  <TableHead>Từ</TableHead>
                  <TableHead>Nghĩa</TableHead>
                  <TableHead className="hidden md:table-cell">Phiên âm</TableHead>
                  <TableHead className="w-48">Kết quả</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.rows.map((row) => (
                  <TableRow
                    key={row.line}
                    className={row.error ? 'bg-destructive/5' : row.duplicate ? 'bg-muted/50' : ''}
                  >
                    <TableCell className="text-muted-foreground tabular-nums">{row.line}</TableCell>
                    <TableCell className="font-medium">{row.card.word}</TableCell>
                    <TableCell className="whitespace-normal">{row.card.meaning}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {row.card.ipa}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.error ? (
                        <span className="flex items-center gap-1 text-destructive">
                          <CircleAlert className="size-4 shrink-0" /> {rowErrorMessage(row.error)}
                        </span>
                      ) : row.duplicate ? (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <CopyX className="size-4 shrink-0" /> Trùng, bỏ qua
                        </span>
                      ) : (
                        <span className="text-success">Sẽ được thêm</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
