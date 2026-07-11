import { useQuery } from '@tanstack/react-query'
import { fetchPolicyHistory, fetchScoreHistory, fetchWebsiteProfile } from '../api/client'

export function useWebsiteProfile(domain: string) {
  return useQuery({
    queryKey: ['website-profile', domain],
    queryFn: () => fetchWebsiteProfile(domain),
    enabled: Boolean(domain),
  })
}

export function useScoreHistory(domain: string) {
  return useQuery({
    queryKey: ['score-history', domain],
    queryFn: () => fetchScoreHistory(domain),
    enabled: Boolean(domain),
  })
}

export function usePolicyHistory(domain: string) {
  return useQuery({
    queryKey: ['policy-history', domain],
    queryFn: () => fetchPolicyHistory(domain),
    enabled: Boolean(domain),
  })
}
