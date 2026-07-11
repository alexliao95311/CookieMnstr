import type { HomePageData, WebsiteProfile, WebsiteSummary } from '../types/website'
import type { RankingsResponse } from '../types/rankings'
import type { PolicyHistoryResponse, ScoreHistoryPoint } from '../types/history'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5433'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function getJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init)
  if (!response.ok) {
    const text = await response.text()
    let detail = `Request to ${path} failed with status ${response.status}`
    try {
      const body = JSON.parse(text) as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      if (text) detail = text
    }
    throw new ApiError(detail, response.status)
  }
  return response.json() as Promise<T>
}

export function fetchHomePageData(): Promise<HomePageData> {
  return getJSON<HomePageData>('/api/home')
}

export function fetchRankings(category?: string): Promise<RankingsResponse> {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  return getJSON<RankingsResponse>(`/api/rankings${query}`)
}

export function fetchWebsiteProfile(domain: string): Promise<WebsiteProfile> {
  return getJSON<WebsiteProfile>(`/api/websites/${encodeURIComponent(domain)}`)
}

export function scanWebsiteLive(domain: string): Promise<WebsiteProfile> {
  return getJSON<WebsiteProfile>(`/api/websites/${encodeURIComponent(domain)}/scan`, {
    method: 'POST',
  })
}

export async function fetchWebsiteProfileOrScan(domain: string): Promise<WebsiteProfile> {
  try {
    return await fetchWebsiteProfile(domain)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return scanWebsiteLive(domain)
    }
    throw error
  }
}

export function fetchScoreHistory(domain: string): Promise<ScoreHistoryPoint[]> {
  return getJSON<ScoreHistoryPoint[]>(`/api/websites/${encodeURIComponent(domain)}/score-history`)
}

export function fetchPolicyHistory(domain: string): Promise<PolicyHistoryResponse> {
  return getJSON<PolicyHistoryResponse>(`/api/websites/${encodeURIComponent(domain)}/policy-history`)
}

export function searchWebsites(query: string): Promise<WebsiteSummary[]> {
  return getJSON<WebsiteSummary[]>(`/api/websites?q=${encodeURIComponent(query)}`)
}
