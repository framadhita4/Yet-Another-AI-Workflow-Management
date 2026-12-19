import type { Edge } from '@xyflow/react'

import type { WorkflowRfNode } from '#/lib/workflow/types/graph'

export type AppWorkflowDto = {
  uuid: string
  appUuid: string
  name: string
  description?: string
  version: number
  nodes: Array<WorkflowRfNode>
  edges: Array<Edge>
  createdAt: string
  updatedAt?: string
}

export type CreateWorkflowInput = {
  appId: string
  name: string
  description?: string
  nodes?: Array<WorkflowRfNode>
  edges?: Array<Edge>
}

export type UpdateWorkflowInput = {
  appId: string
  workflowId: string
  name?: string
  description?: string | null
  nodes?: Array<WorkflowRfNode>
  edges?: Array<Edge>
}
