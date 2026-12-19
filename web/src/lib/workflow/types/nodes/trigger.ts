import type { HttpMethod } from '../enums'
import type { BaseNodeData } from '../node-base'

export interface WorkflowInput {
  name: string
  type: 'string' | 'number' | 'boolean' | 'json'
  required: boolean
  defaultValue?: string
}

export interface TriggerParameters {
  inputVariables?: Array<WorkflowInput>
}

export interface WebhookTriggerParameters extends TriggerParameters {
  webhookUrl: string
  method: HttpMethod
}

export interface WebhookTriggerNodeData extends BaseNodeData {
  type: 'webhook_trigger'
  parameters: WebhookTriggerParameters
}

// Manual trigger with optional typed inputs.
export interface ManualTriggerNodeData extends BaseNodeData {
  type: 'manual_trigger'
  parameters: TriggerParameters
}

// Chat trigger exposes the message, session ID and bounded conversation history.
export interface ChatTriggerNodeData extends BaseNodeData {
  type: 'chat_trigger'
  parameters: TriggerParameters & {
    memory?: { enabled: boolean; maxMessages: number }
  }
}

export type TriggerNodeData = ManualTriggerNodeData | ChatTriggerNodeData | WebhookTriggerNodeData

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
