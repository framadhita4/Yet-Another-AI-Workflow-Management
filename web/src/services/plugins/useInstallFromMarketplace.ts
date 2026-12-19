import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { InstallMarketplaceInput, PluginDto } from '#/lib/types/plugins.type'

export default function useInstallFromMarketplace(
  options?: UseMutationOptions<PluginDto, unknown, InstallMarketplaceInput, unknown>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: InstallMarketplaceInput) => {
      const { slug, version, auto_update_mode, force } = input
      const body: Record<string, unknown> = {}
      if (version) body.version = version
      if (auto_update_mode) body.auto_update_mode = auto_update_mode
      if (force) body.force = force

      return fetchHelper<PluginDto>(
        `/api/marketplace/plugins/${encodeURIComponent(slug)}/install`,
        {
          method: 'POST',
          json: Object.keys(body).length > 0 ? body : undefined,
        },
      )
    },
    ...options,
    onSuccess: (data, variables, ...rest) => {
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGINS] })
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGIN_MODELS, variables.slug] })

      toast({
        variant: 'success',
        title: 'Plugin installed',
        description: `${data.manifest_json.name || variables.slug} has been installed.`,
      })

      options?.onSuccess?.(data, variables, ...rest)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not install plugin.'

      toast({
        variant: 'destructive',
        title: 'Failed to install plugin',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
