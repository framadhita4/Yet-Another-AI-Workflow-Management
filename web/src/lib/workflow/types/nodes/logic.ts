import type { VariableOption } from '#/components/ui/form/variable-input'

import type { ConditionMatchType, ConditionOperator, ConditionType } from '../enums'
import type { BaseNodeData } from '../node-base'

// CONDITION NODE
export interface ConditionRule {
  field?: VariableOption
  operator: ConditionOperator
  value?: string
}

export interface ConditionParameter {
  type: ConditionType
  matchType: ConditionMatchType
  rules: Array<ConditionRule>
}

export interface ConditionNodeData extends BaseNodeData {
  type: 'condition'
  parameters: Array<ConditionParameter>
}

// LOOP NODE
export interface LoopParameters {
  itemVariable: string
  maxIterations?: number
  parallel?: boolean
  terminationCondition?: ConditionParameter
}

export interface LoopNodeData extends BaseNodeData {
  type: 'loop'
  parameters: LoopParameters
}
