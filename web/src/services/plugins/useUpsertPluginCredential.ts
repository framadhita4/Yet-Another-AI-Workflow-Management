import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export type UpsertPluginCredentialInput = {
  pluginSlug: string
  credentialName: string
  value: string
}

export default function useUpsertPluginCredential(
  options?: UseMutationOptions<unknown, unknown, UpsertPluginCredentialInput, unknown>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpsertPluginCredentialInput) => {
      return fetchHelper(
        `/api/plugins/${input.pluginSlug}/credentials/${encodeURIComponent(input.credentialName)}`,
        {
          method: 'PUT',
          json: { value: input.value },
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
        title: `${label} saved`,
        description: `Successfully updated ${label}.`,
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
            : `Could not save ${label}. Please try again.`

      toast({
        variant: 'destructive',
        title: `Failed to save ${label}`,
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
