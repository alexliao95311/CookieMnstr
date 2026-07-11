import type { ScanResult } from '../types/scans'
import type { WebsiteProfile } from '../types/website'
import type { PolicyAnalyzeResponse } from '../types/policyAnalysis'
import { sanitizeForUpload } from './sanitization'
import { buildUploadPayload } from './uploadPayload'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5433'
const MAX_RETRIES = 2

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function getExtensionVersion(): string {
  return chrome.runtime.getManifest().version
}

export async function submitScan(result: ScanResult): Promise<void> {
  const payload = sanitizeForUpload(buildUploadPayload(result, getExtensionVersion()))
  let lastError: Error | undefined

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/scans`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        throw new Error(`Scan submission failed with status ${response.status}`)
      }
      return
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      if (attempt < MAX_RETRIES) {
        await sleep(400 * (attempt + 1))
      }
    }
  }

  throw lastError ?? new Error('Scan submission failed')
}

export async function fetchWebsiteProfile(domain: string): Promise<WebsiteProfile> {
  const response = await fetch(`${API_BASE_URL}/api/websites/${encodeURIComponent(domain)}`)
  if (!response.ok) {
    throw new Error(`Failed to fetch website profile for ${domain}`)
  }
  return response.json() as Promise<WebsiteProfile>
}

/** Fetches the policy page server-side, extracts readable text, and has an
 * LLM extract structured disclosures (never a score) — the scrape and the
 * analysis both happen on the backend, never in the page context. */
export async function analyzePolicy(domain: string, policyUrl: string): Promise<PolicyAnalyzeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/policies/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ domain, policy_url: policyUrl }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.detail ?? `Policy analysis failed with status ${response.status}`)
  }
  return response.json() as Promise<PolicyAnalyzeResponse>
}

/** Asks the backend to have an LLM guess a cookie's purpose from its name
 * alone (never its value) — used only as a fallback for cookies the local
 * pattern list in data/cookiePatterns.ts doesn't recognize. */
export async function explainCookie(name: string, domain?: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/cookies/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, domain }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.detail ?? `Cookie explanation failed with status ${response.status}`)
  }
  const data = (await response.json()) as { purpose: string }
  return data.purpose
}
