export function websiteUrl(domain: string): string {
  const normalized = domain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '')
  return `https://${normalized}`
}
