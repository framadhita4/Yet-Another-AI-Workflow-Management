import type { UseQueryOptions } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { fetchHelper } from '#/lib/fetch-helper'
import { buildPluginsListUrl, listPluginsQueryKey } from '#/lib/utils/plugins-api'

import type { PluginDto } from '../../lib/types/plugins.type'

type ListPluginsQueryOptions = Pick<UseQueryOptions<Array<PluginDto>>, 'enabled'>

export default function useListPlugins(
  params?: Record<string, unknown>,
  queryOptions?: ListPluginsQueryOptions,
) {
  const { enabled = true } = queryOptions ?? {}

  return useQuery({
    queryKey: listPluginsQueryKey(params),
    queryFn: () => fetchHelper<Array<PluginDto>>(buildPluginsListUrl(params)),
    enabled: enabled && typeof window !== 'undefined',
  })
}
