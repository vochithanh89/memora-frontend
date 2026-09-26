// Xử lý header Cookie / Set-Cookie khi server (SSR) tự gọi API thay cho trình duyệt.

export function parseCookieHeader(header: string | null | undefined): Map<string, string> {
  const cookies = new Map<string, string>()
  for (const part of header?.split(';') ?? []) {
    const eq = part.indexOf('=')
    if (eq > 0) cookies.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim())
  }
  return cookies
}

/** Áp các `Set-Cookie` lên header Cookie hiện có (cookie bị xóa thì bỏ đi). */
export function applySetCookies(header: string | null | undefined, setCookies: string[]): string {
  const cookies = parseCookieHeader(header)
  for (const setCookie of setCookies) {
    const [pair = '', ...attrs] = setCookie.split(';')
    const eq = pair.indexOf('=')
    if (eq <= 0) continue
    const name = pair.slice(0, eq).trim()
    const value = pair.slice(eq + 1).trim()
    const deleted = !value || attrs.some((a) => /^\s*max-age=0\s*$/i.test(a))
    if (deleted) cookies.delete(name)
    else cookies.set(name, value)
  }
  return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
}
