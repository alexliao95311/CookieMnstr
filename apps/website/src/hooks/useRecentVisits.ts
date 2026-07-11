import { useCallback, useSyncExternalStore } from 'react'
import { addRecentVisit, clearRecentVisits, getRecentVisits, type RecentVisit } from '../lib/recentVisits'

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener('cookiemnstr-recent-visits', callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener('cookiemnstr-recent-visits', callback)
  }
}

function notify() {
  window.dispatchEvent(new Event('cookiemnstr-recent-visits'))
}

export function useRecentVisits() {
  const visits = useSyncExternalStore(subscribe, getRecentVisits, () => [])

  const recordVisit = useCallback((visit: Omit<RecentVisit, 'visitedAt'>) => {
    addRecentVisit(visit)
    notify()
  }, [])

  const clear = useCallback(() => {
    clearRecentVisits()
    notify()
  }, [])

  return { visits, recordVisit, clear }
}
