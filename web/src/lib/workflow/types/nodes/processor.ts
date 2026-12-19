import type { BaseNodeData } from '../node-base'

export interface LlmProcessorParameters {
  provider: string
  model: string
  temperature: number
  maxTokens?: number
  topP?: number
  frequencyPenalty?: number
  presencePenalty?: number
  stop?: Array<string>
  responseFormat?: 'text' | 'json_object'
  systemPrompt?: string
  prompt?: string
}

export interface LlmProcessorNodeData extends BaseNodeData {
  type: 'llm_processor'
  parameters: LlmProcessorParameters
}

export interface KnowledgeBaseParameters {
  collectionId: string
  collectionName: string
  topK: number
  similarityThreshold?: number
}

export interface KnowledgeBaseNodeData extends BaseNodeData {
  type: 'knowledge_base'
  parameters: KnowledgeBaseParameters
}

export interface PluginNodeParameters {
  pluginId: string
  action: string
  inputSchema?: Record<string, any>
}

export interface PluginNodeData extends BaseNodeData {
  type: 'plugin_node'
  parameters: PluginNodeParameters
}

export type CodeVariableType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'array_number'
  | 'array_string'
  | 'array_boolean'
  | 'array_object'
  | 'object'

export interface CodeInputVar {
  name: string
  variableRef: string
}

export interface CodeOutputVar {
  name: string
  dataType: CodeVariableType
}

export interface CodeExecutorParameters {
  language: 'python3' | 'javascript'
  code: string
  inputVars: Array<CodeInputVar>
  outputVars: Array<CodeOutputVar>
  retryOnFailure: boolean
  errorHandling: 'none' | 'stop' | 'continue'
  description?: string
}

export interface CodeExecutorNodeData extends BaseNodeData {
  type: 'code_executor'
  parameters: CodeExecutorParameters
}

// DOCS EXTRACTOR NODE
export type DocsExtractorSourceType = 'url' | 'file_upload' | 'variable'
export type DocsExtractorOutputFormat = 'markdown' | 'plain_text' | 'json'

export interface DocsExtractorSource {
  type: DocsExtractorSourceType
  /** URL string, variable reference, or empty (for file_upload) */
  value: string
}

export interface DocsExtractorParameters {
  sources: Array<DocsExtractorSource>
  outputFormat: DocsExtractorOutputFormat
  /** Split extracted content into chunks */
  chunking: boolean
  chunkSize?: number
  chunkOverlap?: number
  /** Extract metadata such as title, author, date */
  extractMetadata: boolean
  /** Optional JSONPath / CSS selector to scope extraction */
  contentSelector?: string
}

export interface DocsExtractorNodeData extends BaseNodeData {
  type: 'docs_extractor'
  parameters: DocsExtractorParameters
}
