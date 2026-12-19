import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'

import type { MarketplacePluginDto } from '../../lib/types/plugins.type'

export type MarketplaceSearchParams = {
  search?: string
  category?: string
  plugin_type?: string
}

export default function useSearchMarketplace(params?: MarketplaceSearchParams) {
  const q = new URLSearchParams()
  if (params?.search) q.set('search', params.search)
  if (params?.category) q.set('category', params.category)
  if (params?.plugin_type) q.set('plugin_type', params.plugin_type)
  const suffix = q.toString() ? `?${q.toString()}` : ''

  return useQuery({
    queryKey: [TAGS.MARKETPLACE, params ?? {}],
    queryFn: () => fetchHelper<Array<MarketplacePluginDto>>(`/api/marketplace/plugins${suffix}`),
    enabled: typeof window !== 'undefined',
  })
}
