export type WorkflowNodeType =
  | 'webhook_trigger'
  | 'manual_trigger'
  | 'chat_trigger'
  | 'llm_processor'
  | 'knowledge_base'
  | 'plugin_node'
  | 'code_executor'
  | 'docs_extractor'
  | 'condition'
  | 'loop'
  | 'sub_workflow'
  | 'delay'
  | 'error_handler'
  | 'response'
  | 'note'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type ConditionType = 'if' | 'else_if' | 'else'
export type ConditionMatchType = 'and' | 'or'
export type ConditionOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'is_empty'
  | 'is_not_empty'
export const conditionOperators = [
  {
    value: 'eq',
    label: 'Equals',
  },
  {
    value: 'neq',
    label: 'Not Equals',
  },
  {
    value: 'gt',
    label: 'Greater Than',
  },
  {
    value: 'gte',
    label: 'Greater Than or Equal To',
  },
  {
    value: 'lt',
    label: 'Less Than',
  },
  {
    value: 'lte',
    label: 'Less Than or Equal To',
  },
  {
    value: 'contains',
    label: 'Contains',
  },
  {
    value: 'not_contains',
    label: 'Does Not Contain',
  },
  {
    value: 'starts_with',
    label: 'Starts With',
  },
  {
    value: 'ends_with',
    label: 'Ends With',
  },
  {
    value: 'is_empty',
    label: 'Is Empty',
  },
  {
    value: 'is_not_empty',
    label: 'Is Not Empty',
  },
] as const

export type DelayUnit = 'ms' | 'seconds' | 'minutes' | 'hours'

export type ErrorHandlerScope = 'previous' | 'branch' | 'workflow'
