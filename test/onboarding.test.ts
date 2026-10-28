import { describe, expect, it } from 'vitest'
import { onboardingRedirect } from '@/lib/onboarding'

const PUBLIC = new Set(['/', '/login', '/verify-email'])

describe('onboardingRedirect', () => {
  it('sends users who still need the survey to /onboarding, keeping where they were going', () => {
    expect(onboardingRedirect('/dashboard', '', true, PUBLIC)).toBe('/onboarding?next=%2Fdashboard')
    expect(onboardingRedirect('/decks', '?q=ielts', true, PUBLIC)).toBe(
      '/onboarding?next=%2Fdecks%3Fq%3Dielts',
    )
  })

  it('leaves public pages and the survey page itself alone', () => {
    expect(onboardingRedirect('/', '', true, PUBLIC)).toBeNull()
    expect(onboardingRedirect('/verify-email', '?token=x', true, PUBLIC)).toBeNull()
    expect(onboardingRedirect('/onboarding', '', true, PUBLIC)).toBeNull()
    expect(onboardingRedirect('/placement-test', '', true, PUBLIC)).toBeNull()
  })

  it('does nothing once the survey is done or skipped', () => {
    expect(onboardingRedirect('/dashboard', '', false, PUBLIC)).toBeNull()
  })
})
