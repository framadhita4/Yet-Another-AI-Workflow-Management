import type { Edge } from '@xyflow/react'

import TAGS from '#/constant'
import type { AppWorkflowDto } from '#/lib/types/workflow.type'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'

export type AppWorkflowApiDto = {
  uuid: string
  appUuid: string
  name: string
  description?: string | null
  version: number
  nodes: Array<WorkflowRfNode>
  edges: Array<Edge>
  createdAt: string
  updatedAt?: string | null
}

export function normalizeAppWorkflow(workflow: AppWorkflowApiDto): AppWorkflowDto {
  return {
    uuid: workflow.uuid,
    appUuid: workflow.appUuid,
    name: workflow.name,
    description: workflow.description ?? undefined,
    version: workflow.version,
    nodes: workflow.nodes,
    edges: workflow.edges,
    createdAt: workflow.createdAt,
    updatedAt: workflow.updatedAt ?? undefined,
  }
}

export function workflowQueryKey(appId: string, workflowId?: string) {
  return workflowId
    ? ([TAGS.WORKFLOWS, appId, workflowId] as const)
    : ([TAGS.WORKFLOWS, appId] as const)
}
