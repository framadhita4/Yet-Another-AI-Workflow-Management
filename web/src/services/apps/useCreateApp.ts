import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { AppDto, CreateAppInput } from '#/lib/types/app.type'
import type { AppApiDto } from '#/lib/utils/app-api'
import { appsQueryKey, normalizeApp } from '#/lib/utils/app-api'

export default function useCreateApp(
  options?: UseMutationOptions<AppDto, unknown, CreateAppInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.APPS, 'create'],
    mutationFn: async (input) => {
      const app = await fetchHelper<AppApiDto>('/api/apps', {
        method: 'POST',
        json: input,
      })
      return normalizeApp(app)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      await queryClient.invalidateQueries({ queryKey: appsQueryKey() })

      toast({
        variant: 'success',
        title: 'App created',
        description: `App "${data.name}" has been created.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not create app.'

      toast({
        variant: 'destructive',
        title: 'Failed to create app',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
