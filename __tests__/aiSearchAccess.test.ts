import { describe, expect, it } from 'vitest'
import { AI_SEARCH_ALLOWED_PAGES, aiSearchBotMayFetch } from '../lib/security/botBlocklist'

describe('AI search crawler access', () => {
  it('opens home, blog, apply pages and online-apply visa routes', () => {
    for (const p of ['/', '/blog/x', '/destinations/japan', '/visa/Pakistan/Malaysia', '/visa/Pakistan/Sri%20Lanka']) {
      expect(aiSearchBotMayFetch(p), p).toBe(true)
    }
  })
  it('keeps the rest closed', () => {
    for (const p of ['/visa/Pakistan/France', '/go/ivisa', '/api/x', '/blogger', '/passport-scanner']) {
      expect(aiSearchBotMayFetch(p), p).toBe(false)
    }
  })
  it('lists a few hundred pages at most', () => {
    expect(AI_SEARCH_ALLOWED_PAGES.length).toBeGreaterThan(100)
    expect(AI_SEARCH_ALLOWED_PAGES.length).toBeLessThan(400)
  })
})
