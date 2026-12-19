import type { Node } from '@xyflow/react'
import {
  AlertTriangle,
  BrainCircuit,
  Clock,
  Code2,
  Database,
  FileSearch2,
  GitBranch,
  MessageSquare,
  MousePointer2,
  Repeat,
  Reply,
  Webhook,
  Workflow,
} from 'lucide-react'

import type { WorkflowNodeType } from './types/enums'
import type { WorkflowNodeData } from './types/node-data'
import type { ConditionNodeData, LoopNodeData } from './types/nodes/logic'
import type {
  CodeExecutorNodeData,
  DocsExtractorNodeData,
  KnowledgeBaseNodeData,
  LlmProcessorNodeData,
} from './types/nodes/processor'
import type {
  ChatTriggerNodeData,
  ManualTriggerNodeData,
  WebhookTriggerNodeData,
} from './types/nodes/trigger'
import type {
  DelayNodeData,
  ErrorHandlerNodeData,
  ResponseNodeData,
  SubWorkflowNodeData,
} from './types/nodes/utility'

export interface NodeTemplate {
  type: WorkflowNodeType
  label: string
  icon: typeof Webhook
  category: 'trigger' | 'processor' | 'logic' | 'utility' | 'tool'
  createData: (id: string) => WorkflowNodeData
}

let nodeCounter = 0

function generateNodeId(): string {
  nodeCounter++
  return `node_${Date.now()}_${nodeCounter}`
}

export const nodeTemplates: Array<NodeTemplate> = [
  {
    type: 'webhook_trigger',
    label: 'Webhook Trigger',
    icon: Webhook,
    category: 'trigger',
    createData: (id: string): WebhookTriggerNodeData => ({
      id: id as `node_${string}`,
      type: 'webhook_trigger',
      label: 'Webhook Trigger',
      inputs: [],
      outputs: [{ id: 'port_payload' as const, label: 'payload', dataType: 'json' }],
      parameters: {
        webhookUrl: 'https://api.YAWM.dev/webhooks/new',
        method: 'POST',
      },
    }),
  },
  {
    type: 'manual_trigger',
    label: 'Manual Trigger',
    icon: MousePointer2,
    category: 'trigger',
    createData: (id: string): ManualTriggerNodeData => ({
      id: id as `node_${string}`,
      type: 'manual_trigger',
      label: 'Manual Trigger',
      inputs: [],
      outputs: [{ id: 'port_out' as const, label: 'output', dataType: 'json' }],
      parameters: {},
    }),
  },
  {
    type: 'chat_trigger',
    label: 'Chat Trigger',
    icon: MessageSquare,
    category: 'trigger',
    createData: (id: string): ChatTriggerNodeData => ({
      id: id as `node_${string}`,
      type: 'chat_trigger',
      label: 'Chat Trigger',
      inputs: [],
      outputs: [{ id: 'port_message' as const, label: 'chat.message', dataType: 'string' }],
      parameters: {},
    }),
  },
  {
    type: 'llm_processor',
    label: 'LLM',
    icon: BrainCircuit,
    category: 'processor',
    createData: (id: string): LlmProcessorNodeData => ({
      id: id as `node_${string}`,
      type: 'llm_processor',
      label: 'LLM',
      inputs: [
        { id: 'port_prompt' as const, label: 'Prompt', dataType: 'json' },
        { id: 'port_context' as const, label: 'Knowledge Base (RAG)', dataType: 'json' },
        { id: 'port_tools' as const, label: 'Tools', dataType: 'json' },
      ],
      outputs: [{ id: 'port_response' as const, label: 'response', dataType: 'json' }],
      parameters: {
        provider: 'yawm:openai',
        model: 'gpt-4o-mini',
        temperature: 0.7,
        maxTokens: 1024,
        topP: 1.0,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        responseFormat: 'text',
      },
    }),
  },
  {
    type: 'knowledge_base',
    label: 'Knowledge Base',
    icon: Database,
    category: 'processor',
    createData: (id: string): KnowledgeBaseNodeData => ({
      id: id as `node_${string}`,
      type: 'knowledge_base',
      label: 'Knowledge Base',
      inputs: [],
      outputs: [{ id: 'port_context' as const, label: 'context', dataType: 'json' }],
      parameters: {
        collectionId: '',
        collectionName: '',
        topK: 5,
        similarityThreshold: 0.7,
      },
    }),
  },
  {
    type: 'code_executor',
    label: 'Code',
    icon: Code2,
    category: 'processor',
    createData: (id: string): CodeExecutorNodeData => ({
      id: id as `node_${string}`,
      type: 'code_executor',
      label: 'Code',
      inputs: [{ id: 'port_in' as const, label: 'data', dataType: 'json' }],
      outputs: [{ id: 'port_out' as const, label: 'output', dataType: 'json' }],
      parameters: {
        language: 'python3',
        code: `def main():
    """Return a dict keyed by your OUTPUT VARIABLE names."""
    return {
        "result": "",
    }
`,
        inputVars: [],
        outputVars: [{ name: 'result', dataType: 'string' }],
        retryOnFailure: false,
        errorHandling: 'none',
      },
    }),
  },
  {
    type: 'condition',
    label: 'Condition',
    icon: GitBranch,
    category: 'logic',
    createData: (id: string): ConditionNodeData => ({
      id: id as `node_${string}`,
      type: 'condition',
      label: 'If / Else',
      inputs: [{ id: 'port_in' as const, label: 'data', dataType: 'json' }],
      outputs: [
        { id: 'port_true' as const, label: 'true', dataType: 'json' },
        { id: 'port_false' as const, label: 'false', dataType: 'json' },
      ],
      parameters: [
        {
          matchType: 'and',
          type: 'if',
          rules: [],
        },
        {
          matchType: 'and',
          type: 'else',
          rules: [],
        },
      ],
    }),
  },
  {
    type: 'docs_extractor',
    label: 'Docs Extractor',
    icon: FileSearch2,
    category: 'processor',
    createData: (id: string): DocsExtractorNodeData => ({
      id: id as `node_${string}`,
      type: 'docs_extractor',
      label: 'Docs Extractor',
      inputs: [{ id: 'port_in' as const, label: 'source', dataType: 'json' }],
      outputs: [
        { id: 'port_content' as const, label: 'content', dataType: 'string' },
        { id: 'port_metadata' as const, label: 'metadata', dataType: 'json' },
        { id: 'port_chunks' as const, label: 'chunks', dataType: 'json' },
      ],
      parameters: {
        sources: [{ type: 'url', value: '' }],
        outputFormat: 'markdown',
        chunking: false,
        chunkSize: 512,
        chunkOverlap: 64,
        extractMetadata: true,
        contentSelector: '',
      },
    }),
  },
  {
    type: 'loop',
    label: 'Loop',
    icon: Repeat,
    category: 'logic',
    createData: (id: string): LoopNodeData => ({
      id: id as `node_${string}`,
      type: 'loop',
      label: 'Loop',
      inputs: [{ id: 'port_array' as const, label: 'array', dataType: 'json' }],
      outputs: [
        { id: 'port_item' as const, label: 'item', dataType: 'json' },
        { id: 'port_done' as const, label: 'done', dataType: 'json' },
      ],
      parameters: {
        itemVariable: 'item',
        maxIterations: 100,
        parallel: false,
      },
    }),
  },
  {
    type: 'sub_workflow',
    label: 'Sub Workflow',
    icon: Workflow,
    category: 'utility',
    createData: (id: string): SubWorkflowNodeData => ({
      id: id as `node_${string}`,
      type: 'sub_workflow',
      label: 'Sub Workflow',
      inputs: [{ id: 'port_in' as const, label: 'input', dataType: 'json' }],
      outputs: [{ id: 'port_out' as const, label: 'output', dataType: 'json' }],
      parameters: {
        workflowId: '',
        workflowName: 'Select Workflow',
        inheritContext: true,
      },
    }),
  },
  {
    type: 'delay',
    label: 'Delay',
    icon: Clock,
    category: 'utility',
    createData: (id: string): DelayNodeData => ({
      id: id as `node_${string}`,
      type: 'delay',
      label: 'Delay',
      inputs: [{ id: 'port_in' as const, label: 'input', dataType: 'json' }],
      outputs: [{ id: 'port_out' as const, label: 'output', dataType: 'json' }],
      parameters: {
        duration: 1,
        unit: 'seconds',
      },
    }),
  },
  {
    type: 'error_handler',
    label: 'Error Handler',
    icon: AlertTriangle,
    category: 'utility',
    createData: (id: string): ErrorHandlerNodeData => ({
      id: id as `node_${string}`,
      type: 'error_handler',
      label: 'Error Handler',
      inputs: [{ id: 'port_error' as const, label: 'error', dataType: 'json' }],
      outputs: [{ id: 'port_handled' as const, label: 'handled', dataType: 'json' }],
      parameters: {
        scope: 'previous',
        retryCount: 3,
        retryDelay: 1000,
      },
    }),
  },
  {
    type: 'response',
    label: 'Response',
    icon: Reply,
    category: 'utility',
    createData: (id: string): ResponseNodeData => ({
      id: id as `node_${string}`,
      type: 'response',
      label: 'Response',
      inputs: [{ id: 'port_in' as const, label: 'response', dataType: 'json' }],
      outputs: [{ id: 'port_response' as const, label: 'response', dataType: 'json' }],
      parameters: {
        response: '',
        statusCode: 200,
        format: 'text',
      },
    }),
  },
]

export function createNodeFromTemplate(
  template: NodeTemplate,
  position: { x: number; y: number },
): Node<WorkflowNodeData> {
  const id = generateNodeId()
  return {
    id,
    type: template.type,
    position,
    data: template.createData(id),
  }
}

export function getTemplateByType(type: WorkflowNodeType): NodeTemplate | undefined {
  return nodeTemplates.find((t) => t.type === type)
}
