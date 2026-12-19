import { useQuery } from '@tanstack/react-query'

import { fetchHelper } from '#/lib/fetch-helper'
import type { AppWorkflowApiDto } from '#/lib/utils/workflow-api'
import { normalizeAppWorkflow, workflowQueryKey } from '#/lib/utils/workflow-api'

export default function useGetWorkflow(appId: string, workflowId: string) {
  return useQuery({
    queryKey: workflowQueryKey(appId, workflowId),
    queryFn: async () => {
      const workflow = await fetchHelper<AppWorkflowApiDto>(
        `/api/apps/${appId}/workflows/${workflowId}`,
      )
      return normalizeAppWorkflow(workflow)
    },
    enabled: Boolean(appId) && Boolean(workflowId) && typeof window !== 'undefined',
  })
}
