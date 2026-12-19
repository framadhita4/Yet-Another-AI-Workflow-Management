import type { ConditionNodeData, LoopNodeData } from './nodes/logic'
import type {
  CodeExecutorNodeData,
  DocsExtractorNodeData,
  KnowledgeBaseNodeData,
  LlmProcessorNodeData,
  PluginNodeData,
} from './nodes/processor'
import type {
  ChatTriggerNodeData,
  ManualTriggerNodeData,
  WebhookTriggerNodeData,
} from './nodes/trigger'
import type {
  DelayNodeData,
  ErrorHandlerNodeData,
  NoteNodeData,
  ResponseNodeData,
  SubWorkflowNodeData,
} from './nodes/utility'

export type WorkflowNodeData =
  | WebhookTriggerNodeData
  | ManualTriggerNodeData
  | ChatTriggerNodeData
  | LlmProcessorNodeData
  | KnowledgeBaseNodeData
  | PluginNodeData
  | CodeExecutorNodeData
  | DocsExtractorNodeData
  | ConditionNodeData
  | LoopNodeData
  | SubWorkflowNodeData
  | DelayNodeData
  | ErrorHandlerNodeData
  | ResponseNodeData
  | NoteNodeData
