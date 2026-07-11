import { describe, expect, it } from 'vitest'
import { classifyCookieName, describeCookieName } from '../data/cookiePatterns'

describe('cookie name helpers', () => {
  it('classifies known analytics cookies', () => {
    expect(classifyCookieName('_ga')).toBe('analytics')
    expect(classifyCookieName('_ga_ABC123')).toBe('analytics')
    expect(classifyCookieName('_gid')).toBe('analytics')
    expect(classifyCookieName('_gat')).toBe('analytics')
    expect(classifyCookieName('_gat_UA-12345')).toBe('analytics')
  })

  it('classifies known advertising cookies', () => {
    expect(classifyCookieName('_fbp')).toBe('advertising')
    expect(classifyCookieName('fr')).toBe('advertising')
    expect(classifyCookieName('_gcl_au')).toBe('advertising')
  })

  it('classifies known essential/authentication cookies', () => {
    expect(classifyCookieName('sessionid')).toBe('essential')
    expect(classifyCookieName('csrftoken')).toBe('essential')
    expect(classifyCookieName('session')).toBe('essential')
    expect(classifyCookieName('user_session')).toBe('essential')
    expect(classifyCookieName('csrf')).toBe('essential')
    expect(classifyCookieName('csrf_state')).toBe('essential')
    expect(classifyCookieName('auth')).toBe('essential')
    expect(classifyCookieName('is_authenticated')).toBe('essential')
    expect(classifyCookieName('token')).toBe('essential')
    expect(classifyCookieName('api_token')).toBe('essential')
  })

  it('classifies known preference cookies', () => {
    expect(classifyCookieName('theme')).toBe('preferences')
  })

  it('falls back to unknown for unrecognized cookies', () => {
    expect(classifyCookieName('totally_custom_cookie')).toBe('unknown')
  })

  it('describes known cookie purposes and falls back for unknown cookies', () => {
    expect(describeCookieName('_ga')).toContain('Google Analytics')
    expect(describeCookieName('totally_custom_cookie')).toBe(
      'Unknown cookie purpose; likely a site-specific or custom cookie.',
    )
  })
})
