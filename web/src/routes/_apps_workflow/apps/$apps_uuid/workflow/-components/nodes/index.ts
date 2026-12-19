import ConditionNode from './logic/condition-node'
import LoopNode from './logic/loop-node'
import CodeExecutorNode from './processor/code-executor-node'
import DocsExtractorNode from './processor/docs-extractor-node'
import KnowledgeBaseNode from './processor/knowledge-base-node'
import LlmProcessorNode from './processor/llm-processor-node'
import PluginNode from './processor/plugin-node'
import ChatTriggerNode from './trigger/chat-trigger-node'
import ManualTriggerNode from './trigger/manual-trigger-node'
import WebhookTriggerNode from './trigger/webhook-trigger-node'
import DelayNode from './utility/delay-node'
import ErrorHandlerNode from './utility/error-handler-node'
import ResponseNode from './utility/response-node'
import SubWorkflowNode from './utility/sub-workflow-node'

export const nodeTypes = {
  webhook_trigger: WebhookTriggerNode,
  manual_trigger: ManualTriggerNode,
  chat_trigger: ChatTriggerNode,
  llm_processor: LlmProcessorNode,
  knowledge_base: KnowledgeBaseNode,
  code_executor: CodeExecutorNode,
  docs_extractor: DocsExtractorNode,
  plugin_node: PluginNode,
  condition: ConditionNode,
  loop: LoopNode,
  delay: DelayNode,
  error_handler: ErrorHandlerNode,
  response: ResponseNode,
  sub_workflow: SubWorkflowNode,
} as const
