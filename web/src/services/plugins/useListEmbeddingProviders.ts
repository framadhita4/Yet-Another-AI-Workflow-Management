import { useQueries } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { PluginDto, PluginModelDto } from '#/lib/types/plugins.type'

import useListPlugins from './useListPlugins'

export type EmbeddingProviderGroup = {
  provider: string
  label: string
  models: Array<PluginModelDto>
}

function providerLabel(plugin: PluginDto): string {
  const displayName = plugin.manifest_json.display_name
  return typeof displayName === 'string' ? displayName : plugin.slug.replace(/^yawm:/, '')
}

export default function useListEmbeddingProviders() {
  const pluginsQuery = useListPlugins({ plugin_type: 'model_provider', enabled: true })
  const plugins = pluginsQuery.data ?? []
  const modelQueries = useQueries({
    queries: plugins.map((plugin) => ({
      queryKey: [TAGS.PLUGIN_MODELS, plugin.slug, 'embedding'],
      queryFn: () =>
        fetchHelper<Array<PluginModelDto>>(`/api/plugins/${plugin.slug}/models?category=embedding`),
    })),
  })

  const groups: Array<EmbeddingProviderGroup> = plugins.flatMap((plugin, index) => {
    const models = modelQueries[index]?.data ?? []
    return models.length > 0
      ? [{ provider: plugin.slug, label: providerLabel(plugin), models }]
      : []
  })

  return {
    groups,
    isLoading: pluginsQuery.isLoading || modelQueries.some((query) => query.isLoading),
    isError: pluginsQuery.isError || modelQueries.some((query) => query.isError),
  }
}
