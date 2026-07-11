import { describe, expect, it } from 'vitest'
import { containsForbiddenField, sanitizeForUpload } from '../lib/sanitization'

describe('sanitizeForUpload', () => {
  it('strips top-level sensitive fields', () => {
    const result = sanitizeForUpload({ name: '_ga', value: 'secret-value', domain: 'example.com' })
    expect(result).toEqual({ name: '_ga', domain: 'example.com' })
  })

  it('strips sensitive fields inside nested arrays', () => {
    const result = sanitizeForUpload({
      cookies: [
        { name: '_ga', cookie_value: 'abc' },
        { name: 'sessionid', token: 'xyz' },
      ],
    })
    expect(result).toEqual({ cookies: [{ name: '_ga' }, { name: 'sessionid' }] })
  })

  it('is case-insensitive for forbidden field names', () => {
    const result = sanitizeForUpload({ Authorization: 'Bearer abc', ok: true })
    expect(result).toEqual({ ok: true })
  })
})

describe('containsForbiddenField', () => {
  it('detects forbidden fields anywhere in the payload', () => {
    expect(containsForbiddenField({ nested: { deep: { password: 'x' } } })).toBe(true)
  })

  it('returns false when no forbidden fields are present', () => {
    expect(containsForbiddenField({ name: '_ga', domain: 'example.com' })).toBe(false)
  })
})
