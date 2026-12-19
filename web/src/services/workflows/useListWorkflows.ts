import { useQuery } from '@tanstack/react-query'

import { fetchHelper } from '#/lib/fetch-helper'
import type { AppWorkflowDto } from '#/lib/types/workflow.type'
import type { AppWorkflowApiDto } from '#/lib/utils/workflow-api'
import { normalizeAppWorkflow, workflowQueryKey } from '#/lib/utils/workflow-api'

export default function useListWorkflows(appId: string) {
  return useQuery({
    queryKey: workflowQueryKey(appId),
    queryFn: async () => {
      const workflows = await fetchHelper<Array<AppWorkflowApiDto>>(`/api/apps/${appId}/workflows`)
      return workflows.map(normalizeAppWorkflow) satisfies Array<AppWorkflowDto>
    },
    enabled: Boolean(appId) && typeof window !== 'undefined',
  })
}
