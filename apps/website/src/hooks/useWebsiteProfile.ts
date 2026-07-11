import { useQuery } from '@tanstack/react-query'
import { fetchPolicyHistory, fetchScoreHistory, fetchWebsiteProfileOrScan } from '../api/client'

export function useWebsiteProfile(domain: string) {
  return useQuery({
    queryKey: ['website-profile', domain],
    queryFn: () => fetchWebsiteProfileOrScan(domain),
    enabled: Boolean(domain),
    retry: false,
  })
}

export function useScoreHistory(domain: string, enabled = true) {
  return useQuery({
    queryKey: ['score-history', domain],
    queryFn: () => fetchScoreHistory(domain),
    enabled: enabled && Boolean(domain),
    retry: false,
  })
}

export function usePolicyHistory(domain: string, enabled = true) {
  return useQuery({
    queryKey: ['policy-history', domain],
    queryFn: () => fetchPolicyHistory(domain),
    enabled: enabled && Boolean(domain),
    retry: false,
  })
}
