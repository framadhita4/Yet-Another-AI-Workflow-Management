import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export default function useCreatePluginWebhook(
  options?: UseMutationOptions<{ url_path: string }, unknown, string, unknown>,
) {
  return useMutation({
    mutationFn: (pluginSlug: string) =>
      fetchHelper<{ url_path: string }>(`/api/plugins/${pluginSlug}/webhooks`, {
        method: 'POST',
      }),
    ...options,
    onSuccess: (data, pluginSlug, onMutateResult, context) => {
      toast({
        variant: 'success',
        title: 'Webhook URL generated',
        description: 'Public webhook URL is ready to use.',
      })
      options?.onSuccess?.(data, pluginSlug, onMutateResult, context)
    },
    onError: (error, pluginSlug, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Failed to generate webhook URL.'

      toast({
        variant: 'destructive',
        title: 'Generation failed',
        description: message,
      })

      options?.onError?.(error, pluginSlug, onMutateResult, context)
    },
  })
}
