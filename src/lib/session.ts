import { applySetCookies, parseCookieHeader } from './cookies'
import { callApi } from './server-api'
import type { User } from './types'

export type Session =
  | { status: 'authenticated'; user: User; setCookies: string[] }
  | { status: 'anonymous'; setCookies: string[] }
  // Refresh token vừa được một request song song (tab khác) đổi mới: trình duyệt đã có cookie
  // mới nhưng request này chưa gửi kèm. Chỉ cần tải lại trang là xong.
  | { status: 'retry' }

const fetchMe = (cookie: string) => callApi('/v1/me', { headers: { cookie } })

const readUser = async (res: Response) => ((await res.json()) as { user: User }).user

/**
 * Xác định user từ cookie của request. Access token hết hạn thì tự refresh và trả về các
 * `Set-Cookie` mới để middleware chuyển tiếp cho trình duyệt.
 */
export async function resolveSession(cookieHeader: string | null): Promise<Session> {
  const cookies = parseCookieHeader(cookieHeader)
  if (!cookies.has('access_token') && !cookies.has('refresh_token')) {
    return { status: 'anonymous', setCookies: [] }
  }

  const me = await fetchMe(cookieHeader ?? '')
  if (me.ok) return { status: 'authenticated', user: await readUser(me), setCookies: [] }
  if (me.status !== 401 || !cookies.has('refresh_token')) {
    return { status: 'anonymous', setCookies: [] }
  }

  const refresh = await callApi('/v1/auth/refresh', {
    method: 'POST',
    headers: { cookie: cookieHeader ?? '' },
  })
  const setCookies = refresh.headers.getSetCookie()
  if (!refresh.ok) return { status: 'anonymous', setCookies }
  if (setCookies.length === 0) return { status: 'retry' }

  const retried = await fetchMe(applySetCookies(cookieHeader, setCookies))
  if (!retried.ok) return { status: 'anonymous', setCookies }
  return { status: 'authenticated', user: await readUser(retried), setCookies }
}
