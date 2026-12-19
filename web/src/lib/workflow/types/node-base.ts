import type { WorkflowNodeType } from './enums'
import type { NodeId } from './ids'
import type { HandlePort } from './ports'

export interface BaseNodeData extends Record<string, unknown> {
  id: NodeId
  type: WorkflowNodeType
  label: string
  inputs: Array<HandlePort>
  outputs: Array<HandlePort>
  isActive?: boolean
}
