import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'

import type { PluginCredentialDto } from '../../lib/types/plugins.type'

export default function useListPluginCredentials(pluginSlug: string | undefined) {
  return useQuery({
    queryKey: [TAGS.PLUGIN_CREDENTIALS, pluginSlug],
    queryFn: () =>
      fetchHelper<Array<PluginCredentialDto>>(`/api/plugins/${pluginSlug}/credentials`),
    enabled: typeof window !== 'undefined' && !!pluginSlug,
  })
}
