import { useQuery } from '@tanstack/react-query'
import { fetchRankings } from '../api/client'

export function useRankings(category?: string) {
  return useQuery({
    queryKey: ['rankings', category ?? 'all'],
    queryFn: () => fetchRankings(category),
  })
}
