import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'

import type { PluginModelDto } from '../../lib/types/plugins.type'

type UseListPluginModelsOptions = {
  category?: string
}

export default function useListPluginModels(
  pluginSlug: string | undefined,
  options?: UseListPluginModelsOptions,
) {
  const category = options?.category

  return useQuery({
    queryKey: [TAGS.PLUGIN_MODELS, pluginSlug, category],
    queryFn: () => {
      const params = category ? `?category=${encodeURIComponent(category)}` : ''
      return fetchHelper<Array<PluginModelDto>>(`/api/plugins/${pluginSlug}/models${params}`)
    },
    enabled: typeof window !== 'undefined' && !!pluginSlug,
  })
}
