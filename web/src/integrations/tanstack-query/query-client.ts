import { QueryClient } from '@tanstack/react-query'

/** App-wide query freshness: refetch triggers only run after this window. */
export const QUERY_STALE_TIME_MS = 5 * 60 * 1000

/** Inactive cached queries are kept longer than staleTime before garbage collection. */
export const QUERY_GC_TIME_MS = 15 * 60 * 1000

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        gcTime: QUERY_GC_TIME_MS,
        retry: 1,
      },
    },
  })
}
