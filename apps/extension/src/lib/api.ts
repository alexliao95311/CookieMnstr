import type { ScanResult } from '../types/scans'
import { sanitizeForUpload } from './sanitization'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export async function submitScan(result: ScanResult): Promise<void> {
  const sanitized = sanitizeForUpload(result)
  const response = await fetch(`${API_BASE_URL}/api/scans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sanitized),
  })
  if (!response.ok) {
    throw new Error(`Scan submission failed with status ${response.status}`)
  }
}

export async function fetchWebsiteProfile(domain: string): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/api/websites/${encodeURIComponent(domain)}`)
  if (!response.ok) {
    throw new Error(`Failed to fetch website profile for ${domain}`)
  }
  return response.json()
}
