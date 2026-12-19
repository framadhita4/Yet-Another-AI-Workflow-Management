import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper, FetchHelperError } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { AppWorkflowDto, UpdateWorkflowInput } from '#/lib/types/workflow.type'
import type { AppWorkflowApiDto } from '#/lib/utils/workflow-api'
import { normalizeAppWorkflow, workflowQueryKey } from '#/lib/utils/workflow-api'

export default function useUpdateWorkflow(
  options?: UseMutationOptions<AppWorkflowDto, unknown, UpdateWorkflowInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.WORKFLOWS, 'update'],
    mutationFn: async ({ appId, workflowId, name, description, nodes, edges }) => {
      const workflow = await fetchHelper<AppWorkflowApiDto>(
        `/api/apps/${appId}/workflows/${workflowId}`,
        {
          method: 'PUT',
          json: { name, description, nodes, edges },
        },
      )
      return normalizeAppWorkflow(workflow)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      queryClient.setQueryData(workflowQueryKey(variables.appId, variables.workflowId), data)

      queryClient.setQueryData<Array<AppWorkflowDto>>(workflowQueryKey(variables.appId), (list) => {
        if (!list) return list
        const index = list.findIndex((w) => w.uuid === data.uuid)
        if (index === -1) return list
        const next = [...list]
        next[index] = data
        return next
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not save workflow.'

      toast({
        variant: 'destructive',
        title: 'Failed to save workflow',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
