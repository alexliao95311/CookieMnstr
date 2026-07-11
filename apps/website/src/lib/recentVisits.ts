const STORAGE_KEY = 'cookiemnstr-recent-visits'
const MAX_RECENT = 8

export interface RecentVisit {
  domain: string
  displayName: string
  score: number
  grade: string
  visitedAt: string
}

const EMPTY_VISITS: RecentVisit[] = []
let cachedRaw: string | null | undefined
let cachedVisits: RecentVisit[] = EMPTY_VISITS

function readFromStorage(): RecentVisit[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRaw) {
      return cachedVisits
    }
    cachedRaw = raw
    if (!raw) {
      cachedVisits = EMPTY_VISITS
      return cachedVisits
    }
    const parsed = JSON.parse(raw) as RecentVisit[]
    cachedVisits = Array.isArray(parsed) ? parsed : EMPTY_VISITS
    return cachedVisits
  } catch {
    cachedRaw = null
    cachedVisits = EMPTY_VISITS
    return cachedVisits
  }
}

export function getRecentVisits(): RecentVisit[] {
  return readFromStorage()
}

export function addRecentVisit(visit: Omit<RecentVisit, 'visitedAt'>): void {
  const existing = readFromStorage().filter((item) => item.domain !== visit.domain)
  const next: RecentVisit[] = [{ ...visit, visitedAt: new Date().toISOString() }, ...existing].slice(0, MAX_RECENT)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  cachedRaw = JSON.stringify(next)
  cachedVisits = next
}

export function clearRecentVisits(): void {
  localStorage.removeItem(STORAGE_KEY)
  cachedRaw = null
  cachedVisits = EMPTY_VISITS
}
