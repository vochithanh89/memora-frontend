import type { APIRoute } from 'astro'
import { callApi } from '@/lib/server-api'

/**
 * Proxy `/api/*` → memora-api `/*`, ví dụ `/api/v1/decks` → `/v1/decks`.
 * Frontend và API cùng origin nên cookie httpOnly hoạt động mà không cần CORS.
 */
export const ALL: APIRoute = async ({ request, params }) => {
  const { search } = new URL(request.url)
  const upstream = await callApi(`/${params.path ?? ''}${search}`, request)
  // Trả nguyên status, header (kể cả Set-Cookie) và body từ API.
  return new Response(upstream.body, upstream)
}
