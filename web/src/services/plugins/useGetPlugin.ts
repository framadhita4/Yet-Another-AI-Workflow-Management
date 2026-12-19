import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'

import type { PluginDto } from '../../lib/types/plugins.type'

export default function useGetPlugin(pluginSlug: string | undefined) {
  return useQuery({
    queryKey: [TAGS.PLUGINS, pluginSlug],
    queryFn: () =>
      fetchHelper<{ plugin: PluginDto }>(`/api/plugins/${pluginSlug}`).then((resp) => resp.plugin),
    enabled: typeof window !== 'undefined' && !!pluginSlug,
  })
}
