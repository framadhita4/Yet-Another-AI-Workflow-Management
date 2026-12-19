import type { DelayUnit, ErrorHandlerScope } from '../enums'
import type { BaseNodeData } from '../node-base'

export interface SubWorkflowParameters {
  workflowId: string
  workflowName: string
  inheritContext?: boolean
}

export interface SubWorkflowNodeData extends BaseNodeData {
  type: 'sub_workflow'
  parameters: SubWorkflowParameters
}

export interface DelayParameters {
  duration: number
  unit: DelayUnit
}

export interface DelayNodeData extends BaseNodeData {
  type: 'delay'
  parameters: DelayParameters
}

export interface ErrorHandlerParameters {
  scope: ErrorHandlerScope
  retryCount?: number
  retryDelay?: number
}

export interface ErrorHandlerNodeData extends BaseNodeData {
  type: 'error_handler'
  parameters: ErrorHandlerParameters
}

export type ResponseFormat = 'text' | 'json' | 'markdown'

export interface ResponseParameters {
  response?: string
  statusCode?: number
  format?: ResponseFormat
}

export interface ResponseNodeData extends BaseNodeData {
  type: 'response'
  parameters: ResponseParameters
}

export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'gray'

export interface NoteParameters {
  text: string
  color?: NoteColor
  width?: number
  height?: number
}

export interface NoteNodeData extends BaseNodeData {
  type: 'note'
  parameters: NoteParameters
}
