import { env } from 'cloudflare:workers'

/**
 * Gửi request tới memora-api từ phía server (SSR / proxy).
 * - Production / staging: qua Service Binding `API` (không đi ra Internet).
 * - Dev local: tới `API_DEV_URL` (wrangler dev của memora-api, mặc định :8787).
 *
 * `path` là đường dẫn của API, ví dụ `/v1/health`.
 */
export function callApi(path: string, init?: RequestInit | Request): Promise<Response> {
  if (env.API_DEV_URL) {
    return fetch(new Request(new URL(path, env.API_DEV_URL), init))
  }
  // Host không quan trọng với Service Binding, chỉ cần URL hợp lệ.
  return env.API.fetch(new Request(new URL(path, 'https://memora-api.internal'), init))
}
