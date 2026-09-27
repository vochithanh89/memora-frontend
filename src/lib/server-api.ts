import { env } from 'cloudflare:workers'

/**
 * Gửi request tới memora-api từ phía server (SSR / proxy).
 * - Production: qua Service Binding `API` tới Worker `api` (không đi ra Internet).
 * - Dev local: tới `API_DEV_URL` (wrangler dev của memora-api, mặc định :8787).
 *
 * `path` là đường dẫn của API, ví dụ `/v1/health`.
 */
export function callApi(path: string, init?: RequestInit | Request): Promise<Response> {
  // Không tự đi theo redirect: phản hồi 302 của API (vd callback đăng nhập Google, kèm
  // Set-Cookie) phải tới được trình duyệt nguyên vẹn.
  const base = env.API_DEV_URL || 'https://memora-api.internal'
  const request = new Request(new Request(new URL(path, base), init), { redirect: 'manual' })
  if (env.API_DEV_URL) return fetch(request)
  // Host không quan trọng với Service Binding, chỉ cần URL hợp lệ.
  return env.API.fetch(request)
}
