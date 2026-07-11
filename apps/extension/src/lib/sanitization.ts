const FORBIDDEN_FIELDS = new Set([
  'value',
  'cookie_value',
  'token',
  'authorization',
  'password',
  'auth_token',
  'access_token',
  'refresh_token',
  'user_id',
  'userid',
  'email',
  'form_data',
  'browsing_history',
])

/**
 * Recursively strips any field whose key matches a known-sensitive name so
 * cookie values, tokens, and credentials can never leave the browser.
 */
export function sanitizeForUpload<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeForUpload(item)) as unknown as T
  }
  if (input && typeof input === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (FORBIDDEN_FIELDS.has(key.toLowerCase())) continue
      result[key] = sanitizeForUpload(value)
    }
    return result as T
  }
  return input
}

export function containsForbiddenField(input: unknown): boolean {
  if (Array.isArray(input)) return input.some(containsForbiddenField)
  if (input && typeof input === 'object') {
    return Object.entries(input as Record<string, unknown>).some(
      ([key, value]) => FORBIDDEN_FIELDS.has(key.toLowerCase()) || containsForbiddenField(value),
    )
  }
  return false
}
