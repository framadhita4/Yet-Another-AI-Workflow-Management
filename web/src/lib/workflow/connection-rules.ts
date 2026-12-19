import type { Connection, Edge } from '@xyflow/react'

import type { WorkflowRfNode } from './types/graph'

const LLM_KB_TARGET_PORT = 'port_context'
const LLM_TOOLS_TARGET_PORT = 'port_tools'

type ConnectionLike = Connection | Edge

/** Validates LLM auxiliary ports: RAG ← knowledge base, tools ← plugin nodes. */
export function isLlmAuxiliaryConnectionAllowed(
  connection: ConnectionLike,
  nodes: Array<WorkflowRfNode>,
): boolean {
  const { source, target, targetHandle } = connection
  if (!source || !target) return true

  const sourceNode = nodes.find((n) => n.id === source)
  const targetNode = nodes.find((n) => n.id === target)
  if (!sourceNode || !targetNode) return true

  const sourceType = sourceNode.data.type
  const targetType = targetNode.data.type

  if (targetType === 'llm_processor' && targetHandle === LLM_KB_TARGET_PORT) {
    return sourceType === 'knowledge_base'
  }

  if (targetType === 'llm_processor' && targetHandle === LLM_TOOLS_TARGET_PORT) {
    return sourceType === 'plugin_node'
  }

  if (sourceType === 'knowledge_base') {
    return targetType === 'llm_processor' && targetHandle === LLM_KB_TARGET_PORT
  }

  if (sourceType === 'plugin_node') {
    return targetType === 'llm_processor' && targetHandle === LLM_TOOLS_TARGET_PORT
  }

  return true
}
