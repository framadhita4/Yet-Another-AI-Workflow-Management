import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { AppDto, UpdateAppInput } from '#/lib/types/app.type'
import type { AppApiDto } from '#/lib/utils/app-api'
import { appQueryKey, appsQueryKey, normalizeApp } from '#/lib/utils/app-api'
import { workflowQueryKey } from '#/lib/utils/workflow-api'

export default function useUpdateApp(
  options?: UseMutationOptions<AppDto, unknown, UpdateAppInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.APPS, 'update'],
    mutationFn: async ({ appId, name, description, icon }) => {
      const app = await fetchHelper<AppApiDto>(`/api/apps/${appId}`, {
        method: 'PUT',
        json: { name, description, icon },
      })
      return normalizeApp(app)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      queryClient.setQueryData(appQueryKey(variables.appId), data)
      await queryClient.invalidateQueries({ queryKey: appsQueryKey() })
      await queryClient.invalidateQueries({ queryKey: workflowQueryKey(variables.appId) })

      toast({
        variant: 'success',
        title: 'App updated',
        description: `App "${data.name}" has been updated.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not update app.'

      toast({
        variant: 'destructive',
        title: 'Failed to update app',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
