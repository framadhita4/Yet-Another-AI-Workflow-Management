import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import { workflowQueryKey } from '#/lib/utils/workflow-api'

type DeleteWorkflowInput = {
  appId: string
  workflowId: string
}

export default function useDeleteWorkflow(
  options?: UseMutationOptions<void, unknown, DeleteWorkflowInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.WORKFLOWS, 'delete'],
    mutationFn: async ({ appId, workflowId }) => {
      await fetchHelper(`/api/apps/${appId}/workflows/${workflowId}`, {
        method: 'DELETE',
      })
    },
    ...options,
    onSuccess: async (_d, variables, ...params) => {
      await queryClient.invalidateQueries({ queryKey: workflowQueryKey(variables.appId) })

      toast({
        variant: 'success',
        title: 'Workflow deleted',
        description: 'Workflow has been deleted.',
      })

      await options?.onSuccess?.(_d, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not delete workflow.'

      toast({
        variant: 'destructive',
        title: 'Failed to delete workflow',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
