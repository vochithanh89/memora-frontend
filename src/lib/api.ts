// Client gọi API từ trình duyệt (React island). Luôn đi qua proxy cùng origin `/api/...`.

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /** Lỗi theo từng field khi `code === 'validation_error'` */
    public readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }
}

type ErrorBody = {
  error?: { code?: string; message?: string; fields?: Record<string, string> }
}

let refreshing: Promise<boolean> | null = null

/** Gọi refresh một lần cho dù nhiều request cùng nhận 401. */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'same-origin' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

/**
 * `path` là đường dẫn của API, ví dụ `/v1/decks`. Body là object sẽ được JSON.stringify.
 * Gặp 401 thì refresh token rồi thử lại đúng 1 lần.
 */
export async function api<T>(
  path: string,
  { body, headers, ...init }: Omit<RequestInit, 'body'> & { body?: unknown } = {},
  canRetry = true,
): Promise<T> {
  const isJson = body !== undefined && !(body instanceof FormData)
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      credentials: 'same-origin',
      headers: { ...(isJson ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: isJson ? JSON.stringify(body) : (body as BodyInit | undefined),
    })
  } catch {
    throw new ApiError(0, 'network_error', 'Network error')
  }

  if (res.status === 401 && canRetry && !path.startsWith('/v1/auth/')) {
    if (await refreshSession()) return api<T>(path, { body, headers, ...init }, false)
  }

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ErrorBody | null
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'http_error',
      data?.error?.message ?? res.statusText,
      data?.error?.fields,
    )
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
