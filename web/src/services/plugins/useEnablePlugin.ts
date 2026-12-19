import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export default function useEnablePlugin(
  options?: UseMutationOptions<unknown, unknown, string, unknown>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (pluginSlug: string) => {
      return fetchHelper(`/api/plugins/${pluginSlug}/enable`, {
        method: 'PUT',
      })
    },
    ...options,
    onSuccess: (data, pluginSlug, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGINS] })
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGINS, pluginSlug] })

      toast({
        variant: 'success',
        title: 'Plugin enabled',
        description: `${pluginSlug} is now enabled.`,
      })

      options?.onSuccess?.(data, pluginSlug, onMutateResult, context)
    },
    onError: (error, pluginSlug, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not enable plugin.'

      toast({
        variant: 'destructive',
        title: 'Failed to enable plugin',
        description: message,
      })

      options?.onError?.(error, pluginSlug, onMutateResult, context)
    },
  })
}
