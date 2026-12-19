import type { Node } from '@xyflow/react'

import type { WorkflowNodeType } from './enums'
import type { EdgeId, NodeId, PortId } from './ids'
import type { WorkflowNodeData } from './node-data'

/** React Flow node with a strict workflow node-type discriminator. */
export type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

export interface WorkflowEdgeData extends Record<string, unknown> {
  sourcePortId: PortId
  targetPortId: PortId
}

export interface WorkflowNode {
  id: NodeId
  type: WorkflowNodeType
  position: { x: number; y: number }
  data: WorkflowNodeData
}

export interface WorkflowEdge {
  id: EdgeId
  source: NodeId
  target: NodeId
  sourceHandle: PortId
  targetHandle: PortId
  data: WorkflowEdgeData
}

export interface WorkflowDefinition {
  id: string
  name: string
  version: number
  nodes: Array<WorkflowNode>
  edges: Array<WorkflowEdge>
}
