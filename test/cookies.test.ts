import { describe, expect, it } from 'vitest'
import { applySetCookies, parseCookieHeader } from '@/lib/cookies'

describe('parseCookieHeader', () => {
  it('parses name=value pairs and keeps "=" inside values', () => {
    const cookies = parseCookieHeader('a=1; token=abc==; empty=')
    expect(Object.fromEntries(cookies)).toEqual({ a: '1', token: 'abc==', empty: '' })
  })

  it('handles a missing header', () => {
    expect(parseCookieHeader(null).size).toBe(0)
  })
})

describe('applySetCookies', () => {
  it('replaces updated cookies and keeps the others', () => {
    const header = applySetCookies('theme=dark; access_token=old; refresh_token=old', [
      'access_token=new; Path=/; HttpOnly; Max-Age=900',
      'refresh_token=new2; Path=/; HttpOnly',
    ])
    expect(header).toBe('theme=dark; access_token=new; refresh_token=new2')
  })

  it('removes deleted cookies', () => {
    const header = applySetCookies('access_token=old; refresh_token=old', [
      'access_token=; Max-Age=0; Path=/',
      'refresh_token=; Path=/; Max-Age=0',
    ])
    expect(header).toBe('')
  })
})
