import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/lib/api'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

afterEach(() => vi.unstubAllGlobals())

describe('api()', () => {
  it('prefixes /api and sends JSON bodies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { id: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api('/v1/decks', { method: 'POST', body: { title: 'A' } })).resolves.toEqual({
      id: 1,
    })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/v1/decks')
    expect(init.body).toBe('{"title":"A"}')
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })

  it('throws ApiError with the API error shape', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(json(404, { error: { code: 'not_found', message: 'Deck not found' } })),
    )
    await expect(api('/v1/decks/x')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'Deck not found',
    } satisfies Partial<ApiError>)
  })

  it('refreshes once on 401 and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { error: { code: 'unauthorized', message: '' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 })) // refresh
      .mockResolvedValueOnce(json(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api('/v1/me')).resolves.toEqual({ ok: true })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/me',
      '/api/v1/auth/refresh',
      '/api/v1/me',
    ])
  })

  it('does not loop when refresh fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { error: { code: 'unauthorized', message: 'expired' } }))
      .mockResolvedValueOnce(json(401, {}))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api('/v1/me')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
