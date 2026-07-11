import { useQuery } from '@tanstack/react-query'
import { fetchHomePageData } from '../api/client'

export function useHomePage() {
  return useQuery({
    queryKey: ['home'],
    queryFn: fetchHomePageData,
  })
}
