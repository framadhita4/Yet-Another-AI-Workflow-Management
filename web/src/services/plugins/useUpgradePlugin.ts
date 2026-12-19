import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { PluginDto, UpgradePluginInput } from '#/lib/types/plugins.type'

export default function useUpgradePlugin(
  options?: UseMutationOptions<PluginDto, unknown, UpgradePluginInput, unknown>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpgradePluginInput) => {
      const { slug, version, force } = input
      const body: Record<string, unknown> = {}
      if (version) body.version = version
      if (force) body.force = force

      return fetchHelper<PluginDto>(`/api/plugins/${encodeURIComponent(slug)}/upgrade`, {
        method: 'POST',
        json: Object.keys(body).length > 0 ? body : undefined,
      })
    },
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGINS] })
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGINS, variables.slug] })
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGIN_MODELS, variables.slug] })

      toast({
        variant: 'success',
        title: 'Plugin upgraded',
        description: `${variables.slug} upgraded successfully.`,
      })

      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not upgrade plugin.'

      toast({
        variant: 'destructive',
        title: 'Failed to upgrade plugin',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
