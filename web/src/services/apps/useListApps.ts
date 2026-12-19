import { useQuery } from '@tanstack/react-query'

import { fetchHelper } from '#/lib/fetch-helper'
import type { AppDto } from '#/lib/types/app.type'
import type { AppApiDto } from '#/lib/utils/app-api'
import { appsQueryKey, normalizeApp } from '#/lib/utils/app-api'

export default function useListApps(category?: string) {
  const queryCategory = category && category !== 'all' ? category : undefined

  return useQuery({
    queryKey: appsQueryKey(queryCategory),
    queryFn: async () => {
      const path = queryCategory
        ? `/api/apps?category=${encodeURIComponent(queryCategory)}`
        : '/api/apps'
      const apps = await fetchHelper<Array<AppApiDto>>(path)
      return apps.map(normalizeApp) satisfies Array<AppDto>
    },
    enabled: typeof window !== 'undefined',
  })
}
