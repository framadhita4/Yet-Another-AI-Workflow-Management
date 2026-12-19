import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AppDto } from '#/lib/types/app.type'
import type { AppApiDto } from '#/lib/utils/app-api'
import { appQueryKey, normalizeApp } from '#/lib/utils/app-api'

export default function useGetApp(appId?: string) {
  return useQuery({
    queryKey: appId ? appQueryKey(appId) : [TAGS.APPS, 'none'],
    queryFn: async () => {
      if (!appId) throw new Error('appId is required')
      const app = await fetchHelper<AppApiDto>(`/api/apps/${appId}`)
      return normalizeApp(app) satisfies AppDto
    },
    enabled: typeof window !== 'undefined' && Boolean(appId),
  })
}
