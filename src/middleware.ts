import { defineMiddleware } from 'astro:middleware'
import { applySetCookies } from '@/lib/cookies'
import { onboardingRedirect } from '@/lib/onboarding'
import { serverApi } from '@/lib/server-fetch'
import { resolveSession } from '@/lib/session'

/** Trang xem được khi chưa đăng nhập. */
const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/register',
  // Mở từ link trong email, có thể trên thiết bị chưa đăng nhập
  '/verify-email',
  '/forgot-password',
  '/reset-password',
])
/** Đã đăng nhập thì không vào lại các trang này. */
const GUEST_ONLY_PATHS = new Set(['/login', '/register', '/forgot-password'])
const RETRY_PARAM = '_session_retry'

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.url)
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname

  // Proxy API, file tĩnh và route nội bộ của Astro không cần phiên đăng nhập.
  if (path.startsWith('/api/') || path.startsWith('/_') || /\.[a-z0-9]+$/i.test(path)) {
    return next()
  }

  const cookieHeader = context.request.headers.get('cookie')
  const session = await resolveSession(cookieHeader)

  // Tab khác vừa refresh token: tải lại một lần để trình duyệt gửi cookie mới.
  if (session.status === 'retry' && !url.searchParams.has(RETRY_PARAM)) {
    url.searchParams.set(RETRY_PARAM, '1')
    return redirect(`${url.pathname}${url.search}`)
  }
  url.searchParams.delete(RETRY_PARAM)

  const user = session.status === 'authenticated' ? session.user : null
  context.locals.user = user
  // Nếu vừa refresh token, request gốc vẫn mang access token cũ: trang SSR phải gọi API bằng
  // cookie đã cập nhật (xem `serverApi()`).
  context.locals.apiCookie = applySetCookies(
    cookieHeader,
    session.status === 'retry' ? [] : session.setCookies,
  )
  // Badge "thẻ đến hạn" của AppLayout: bắt đầu gọi ngay để chạy song song với việc trang lấy
  // dữ liệu, thay vì đợi tới lúc render layout. Lỗi thì coi như 0, không làm hỏng trang.
  context.locals.dueCount =
    user && !user.needsOnboarding && !PUBLIC_PATHS.has(path)
      ? serverApi<{ count: number }>(context, '/v1/reviews/due/count')
          .then((r) => r.count)
          .catch(() => 0)
      : Promise.resolve(0)

  // Vừa đăng ký / đăng nhập Google lần đầu: làm khảo sát trước khi vào app
  const onboardingTarget = user
    ? onboardingRedirect(path, url.search, user.needsOnboarding, PUBLIC_PATHS)
    : null

  // Trang quản trị (F18): người không phải admin thấy 404, không lộ là có trang này
  const isAdminPath = path === '/admin' || path.startsWith('/admin/')

  let response: Response
  if (!user && !PUBLIC_PATHS.has(path)) {
    response = redirect(`/login?next=${encodeURIComponent(`${path}${url.search}`)}`)
  } else if (user && GUEST_ONLY_PATHS.has(path)) {
    response = redirect('/dashboard')
  } else if (isAdminPath && user?.role !== 'admin') {
    response = await context.rewrite('/404')
  } else if (onboardingTarget && !isAdminPath) {
    response = redirect(onboardingTarget)
  } else {
    // Tạo Response mới để chắc chắn sửa được header.
    const res = await next()
    response = new Response(res.body, res)
    // Trang riêng tư: không cache, để bấm Back sau khi đăng xuất không hiện lại nội dung cũ.
    if (!PUBLIC_PATHS.has(path)) response.headers.set('Cache-Control', 'private, no-store')
  }

  if (session.status !== 'retry') {
    for (const cookie of session.setCookies) response.headers.append('Set-Cookie', cookie)
  }
  return response
})

function redirect(location: string) {
  return new Response(null, { status: 302, headers: { Location: location } })
}
