import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { AppWorkflowDto, CreateWorkflowInput } from '#/lib/types/workflow.type'
import type { AppWorkflowApiDto } from '#/lib/utils/workflow-api'
import { normalizeAppWorkflow, workflowQueryKey } from '#/lib/utils/workflow-api'

export default function useCreateWorkflow(
  options?: UseMutationOptions<AppWorkflowDto, unknown, CreateWorkflowInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.WORKFLOWS, 'create'],
    mutationFn: async ({ appId, name, description, nodes, edges }) => {
      const workflow = await fetchHelper<AppWorkflowApiDto>(`/api/apps/${appId}/workflows`, {
        method: 'POST',
        json: { name, description, nodes, edges },
      })
      return normalizeAppWorkflow(workflow)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      await queryClient.invalidateQueries({ queryKey: workflowQueryKey(variables.appId) })

      toast({
        variant: 'success',
        title: 'Workflow created',
        description: `Workflow "${data.name}" has been created.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not create workflow.'

      toast({
        variant: 'destructive',
        title: 'Failed to create workflow',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
