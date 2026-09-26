import type { AstroGlobal } from 'astro'
import { callApi } from './server-api'

/** API trả 404 (vd deck không tồn tại hoặc của user khác) — trang nên hiển thị 404. */
export class NotFoundError extends Error {}

/**
 * Gọi API từ frontmatter của trang `.astro`, dùng cookie phiên của người dùng.
 * `path` là đường dẫn của API, ví dụ `/v1/decks`.
 */
export async function serverApi<T>(Astro: Pick<AstroGlobal, 'locals'>, path: string): Promise<T> {
  const res = await callApi(path, { headers: { cookie: Astro.locals.apiCookie } })
  if (res.status === 404) throw new NotFoundError(path)
  if (!res.ok) throw new Error(`API ${path} responded ${res.status}: ${await res.text()}`)
  return (await res.json()) as T
}
