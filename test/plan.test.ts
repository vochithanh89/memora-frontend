import { describe, expect, it } from 'vitest'
import { formatCountdown, formatVnd, planState, priceLabel } from '@/lib/plan'
import { hasPremiumAccess } from '@/lib/types'

describe('plan (F16)', () => {
  it('planState: Premium > dùng thử > miễn phí', () => {
    expect(planState({ isPremium: true, trialSecondsLeft: 0 })).toBe('premium')
    expect(planState({ isPremium: true, trialSecondsLeft: 600 })).toBe('premium')
    expect(planState({ isPremium: false, trialSecondsLeft: 1 })).toBe('trial')
    expect(planState({ isPremium: false, trialSecondsLeft: 0 })).toBe('free')
  })

  it('hasPremiumAccess: đã mua hoặc còn dùng thử', () => {
    expect(hasPremiumAccess({ isPremium: false, trialSecondsLeft: 30 })).toBe(true)
    expect(hasPremiumAccess({ isPremium: false, trialSecondsLeft: 0 })).toBe(false)
  })

  it('formatCountdown hiển thị mm:ss, không âm', () => {
    expect(formatCountdown(600)).toBe('10:00')
    expect(formatCountdown(65)).toBe('1:05')
    expect(formatCountdown(-3)).toBe('0:00')
  })

  it('formatVnd dùng dấu chấm ngăn cách hàng nghìn', () => {
    expect(formatVnd(99000)).toBe('99.000đ')
  })
})

describe('priceLabel (F18)', () => {
  it('formats the configured price and duration', () => {
    expect(priceLabel({ premiumPriceVnd: 79000, premiumDays: 45 })).toBe('79.000đ / 45 ngày')
  })
})
