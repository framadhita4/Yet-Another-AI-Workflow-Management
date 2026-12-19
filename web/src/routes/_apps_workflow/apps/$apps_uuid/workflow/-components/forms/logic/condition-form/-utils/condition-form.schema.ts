import type { ConditionParameter } from '#/lib/workflow/types/nodes/logic'

/**
 * ConditionNodeData.parameters is an Array<ConditionParameter> at the top level,
 * which doesn't map well to react-hook-form (expects an object).
 * We wrap it in an object so RHF can manage paths like `parameters.0.rules.1`.
 */
export interface ConditionFormValues {
  parameters: Array<ConditionParameter>
}
