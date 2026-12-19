import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export type DeletePluginCredentialInput = {
  pluginSlug: string
  credentialName: string
}

export default function useDeletePluginCredential(
  options?: UseMutationOptions<unknown, unknown, DeletePluginCredentialInput, unknown>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: DeletePluginCredentialInput) => {
      return fetchHelper(
        `/api/plugins/${input.pluginSlug}/credentials/${encodeURIComponent(input.credentialName)}`,
        {
          method: 'DELETE',
        },
      )
    },
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGIN_CREDENTIALS, variables.pluginSlug] })
      void qc.invalidateQueries({ queryKey: [TAGS.PLUGIN_MODELS, variables.pluginSlug] })

      const label = variables.credentialName === 'api_key' ? 'API key' : variables.credentialName
      toast({
        variant: 'success',
        title: `${label} removed`,
        description: `Successfully removed ${label}.`,
      })

      options?.onSuccess?.(data, variables, onMutateResult, context)
    },
    onError: (error, variables, onMutateResult, context) => {
      const label = variables.credentialName === 'api_key' ? 'API key' : variables.credentialName
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : `Could not remove ${label}. Please try again.`

      toast({
        variant: 'destructive',
        title: `Failed to remove ${label}`,
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
