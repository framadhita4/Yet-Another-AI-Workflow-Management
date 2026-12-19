import type { Edge, Node } from '@xyflow/react'

import type { WorkflowNodeData } from './types/node-data'
import type { ConditionNodeData } from './types/nodes/logic'
import type { KnowledgeBaseNodeData, LlmProcessorNodeData } from './types/nodes/processor'
import type { WebhookTriggerNodeData } from './types/nodes/trigger'

const webhookNodeId = 'node_webhook_1' as const
const llmNodeId = 'node_llm_1' as const
const kbNodeId = 'node_kb_1' as const
const condNodeId = 'node_cond_1' as const

export const initialNodes: Array<Node<WorkflowNodeData>> = [
  {
    id: webhookNodeId,
    type: 'webhook_trigger',
    position: { x: 80, y: 140 },
    data: {
      id: webhookNodeId,
      type: 'webhook_trigger',
      label: 'Webhook Trigger',
      inputs: [],
      outputs: [{ id: 'port_payload' as const, label: 'payload', dataType: 'json' }],
      parameters: {
        webhookUrl: 'https://api.YAWM.dev/webhooks/ingest',
        method: 'POST',
      },
    } satisfies WebhookTriggerNodeData,
  },
  {
    id: llmNodeId,
    type: 'llm_processor',
    position: { x: 360, y: 140 },
    data: {
      id: llmNodeId,
      type: 'llm_processor',
      label: 'LLM',
      inputs: [
        { id: 'port_prompt' as const, label: 'Prompt', dataType: 'json' },
        { id: 'port_context' as const, label: 'Knowledge Base (RAG)', dataType: 'json' },
        { id: 'port_tools' as const, label: 'Tools', dataType: 'json' },
      ],
      outputs: [{ id: 'port_response' as const, label: 'response', dataType: 'json' }],
      parameters: {
        provider: '',
        model: '',
        temperature: 0.2,
        maxTokens: 512,
        topP: 1.0,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        responseFormat: 'text',
      },
    } satisfies LlmProcessorNodeData,
  },
  {
    id: kbNodeId,
    type: 'knowledge_base',
    position: { x: 360, y: 300 },
    data: {
      id: kbNodeId,
      type: 'knowledge_base',
      label: 'Knowledge Base',
      inputs: [],
      outputs: [{ id: 'port_context' as const, label: 'context', dataType: 'json' }],
      parameters: {
        collectionId: 'kb_default',
        collectionName: 'Product Docs',
        topK: 5,
        similarityThreshold: 0.72,
      },
    } satisfies KnowledgeBaseNodeData,
  },
  {
    id: condNodeId,
    type: 'condition',
    position: { x: 640, y: 220 },
    data: {
      id: condNodeId,
      type: 'condition',
      label: 'If / Else',
      inputs: [{ id: 'port_in' as const, label: 'data', dataType: 'json' }],
      outputs: [
        { id: 'port_if' as const, label: 'if', dataType: 'json' },
        { id: 'port_else' as const, label: 'else', dataType: 'json' },
      ],
      parameters: [
        {
          type: 'if',
          matchType: 'and',
          rules: [],
        },
        {
          type: 'else',
          matchType: 'and',
          rules: [],
        },
      ],
    } satisfies ConditionNodeData,
  },
]

export const initialEdges: Array<Edge> = [
  {
    id: 'edge_1',
    source: webhookNodeId,
    target: llmNodeId,
    sourceHandle: 'port_payload',
    targetHandle: 'port_prompt',
    type: 'workflow',
    data: { sourcePortId: 'port_payload', targetPortId: 'port_prompt' },
  },
  {
    id: 'edge_2',
    source: kbNodeId,
    target: llmNodeId,
    sourceHandle: 'port_context',
    targetHandle: 'port_context',
    type: 'workflow',
    data: { sourcePortId: 'port_context', targetPortId: 'port_context' },
  },
  {
    id: 'edge_3',
    source: llmNodeId,
    target: condNodeId,
    sourceHandle: 'port_response',
    targetHandle: 'port_in',
    type: 'workflow',
    data: { sourcePortId: 'port_response', targetPortId: 'port_in' },
  },
]
