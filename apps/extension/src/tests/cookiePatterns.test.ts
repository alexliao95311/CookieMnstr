import { describe, expect, it } from 'vitest'
import { classifyCookieName } from '../data/cookiePatterns'

describe('classifyCookieName', () => {
  it('classifies known analytics cookies', () => {
    expect(classifyCookieName('_ga')).toBe('analytics')
    expect(classifyCookieName('_ga_ABC123')).toBe('analytics')
    expect(classifyCookieName('_gid')).toBe('analytics')
  })

  it('classifies known advertising cookies', () => {
    expect(classifyCookieName('_fbp')).toBe('advertising')
    expect(classifyCookieName('fr')).toBe('advertising')
  })

  it('classifies known essential cookies', () => {
    expect(classifyCookieName('sessionid')).toBe('essential')
    expect(classifyCookieName('csrftoken')).toBe('essential')
  })

  it('classifies known preference cookies', () => {
    expect(classifyCookieName('theme')).toBe('preferences')
  })

  it('falls back to unknown for unrecognized cookies', () => {
    expect(classifyCookieName('totally_custom_cookie')).toBe('unknown')
  })
})
