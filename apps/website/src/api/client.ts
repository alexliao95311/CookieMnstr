import type { HomePageData, WebsiteProfile, WebsiteSummary } from '../types/website'
import type { RankingsResponse } from '../types/rankings'
import type { PolicyHistoryResponse, ScoreHistoryPoint } from '../types/history'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5433'

async function getJSON<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`)
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`)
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

export function fetchScoreHistory(domain: string): Promise<ScoreHistoryPoint[]> {
  return getJSON<ScoreHistoryPoint[]>(`/api/websites/${encodeURIComponent(domain)}/score-history`)
}

export function fetchPolicyHistory(domain: string): Promise<PolicyHistoryResponse> {
  return getJSON<PolicyHistoryResponse>(`/api/websites/${encodeURIComponent(domain)}/policy-history`)
}

export function searchWebsites(query: string): Promise<WebsiteSummary[]> {
  return getJSON<WebsiteSummary[]>(`/api/websites?q=${encodeURIComponent(query)}`)
}
