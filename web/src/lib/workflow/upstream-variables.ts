import type { Edge } from '@xyflow/react'

import type { VariableOption, VariableValueType } from '#/components/ui/form/variable-input'

import { isTrigger } from './trigger-inputs'
import type { WorkflowEdgeData } from './types/graph'
import type { WorkflowNodeData } from './types/node-data'
import type { DataType } from './types/ports'

function mapPortDataTypeToVariableValueType(dataType: DataType): VariableValueType {
  switch (dataType) {
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'json':
    case 'document':
    case 'embedding':
    case 'message':
      return 'object'
    default:
      return 'string'
  }
}

type WorkflowNodeLike = {
  id: string
  data: WorkflowNodeData
}

/**
 * Variables exposed to `targetNodeId` from direct predecessor nodes via incoming edges.
 * Each option corresponds to a connected upstream output port.
 */
function getUpstreamVariableOptions(
  targetNodeId: string,
  nodes: Array<WorkflowNodeLike>,
  edges: Array<Edge>,
): Array<VariableOption> {
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const incoming = edges.filter((e) => e.target === targetNodeId)
  const byId = new Map<string, VariableOption>()

  // Trigger context remains available throughout its branch, not just one edge away.
  const ancestors = new Set<string>()
  const pending = [targetNodeId]
  while (pending.length) {
    const id = pending.pop()!
    for (const edge of edges.filter((item) => item.target === id)) {
      if (ancestors.has(edge.source)) continue
      ancestors.add(edge.source)
      pending.push(edge.source)
    }
  }
  for (const id of ancestors) {
    const node = nodeById.get(id)
    if (!node) continue
    if (isTrigger(node.data)) {
      const variables: Array<Pick<VariableOption, 'id' | 'type'>> = (
        node.data.parameters.inputVariables ?? []
      ).map((input) => ({
        id: `inputs.${input.name}`,
        type: input.type === 'json' ? ('object' as const) : input.type,
      }))
      if (node.data.type === 'chat_trigger') {
        variables.push(
          { id: 'chat.message', type: 'string' },
          { id: 'chat.history', type: 'array' },
          { id: 'chat.session_id', type: 'string' },
        )
      } else if (node.data.type === 'webhook_trigger') {
        variables.push({ id: 'payload', type: 'object' })
      }
      for (const variable of variables) {
        byId.set(variable.id, {
          ...variable,
          name: variable.id,
          source: 'upstream',
          nodeId: node.id,
          nodeName: node.data.label,
          description: `Provided by ${node.data.label}`,
        })
      }
    } else if (node.data.type === 'llm_processor') {
      byId.set('chat.message', {
        id: 'chat.message',
        name: `${node.data.label}: chat.message`,
        source: 'upstream',
        nodeId: node.id,
        nodeName: node.data.label,
        type: 'string',
        description: `Output message from ${node.data.label}`,
      })
    }
  }

  for (const edge of incoming) {
    const sourceNode = nodeById.get(edge.source)
    if (!sourceNode) continue

    const data = edge.data as WorkflowEdgeData | undefined
    const sourcePortId =
      (typeof edge.sourceHandle === 'string' && edge.sourceHandle.length > 0
        ? edge.sourceHandle
        : undefined) ?? data?.sourcePortId

    if (!sourcePortId) continue

    const outputPort = sourceNode.data.outputs.find((p) => p.id === sourcePortId)
    if (!outputPort) continue

    const id = `${sourceNode.id}:${outputPort.id}`
    if (byId.has(id)) continue

    const label = sourceNode.data.label
    byId.set(id, {
      id,
      name: `${label}: ${outputPort.label}`,
      source: 'upstream',
      nodeId: sourceNode.id,
      nodeName: label,
      type: mapPortDataTypeToVariableValueType(outputPort.dataType),
      description: `Output “${outputPort.label}” from ${label}`,
    })
  }

  return [...byId.values()]
}

export { getUpstreamVariableOptions }
