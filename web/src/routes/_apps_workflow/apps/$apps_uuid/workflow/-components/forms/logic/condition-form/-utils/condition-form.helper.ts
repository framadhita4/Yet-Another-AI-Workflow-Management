import type { UseFormReturn } from 'react-hook-form'

import type { VariableOption } from '#/components/ui/form/variable-input'
import type { ConditionRule } from '#/lib/workflow/types/nodes/logic'

import type { ConditionFormValues } from './condition-form.schema'

export function useConditionFormOperation(form: UseFormReturn<ConditionFormValues>) {
  const { setValue, getValues } = form

  // CONDITION / PARAMETER
  const addCondition = () => {
    const parameters = getValues('parameters')
    const nextParameters = [...parameters]
    nextParameters.splice(nextParameters.length - 1, 0, {
      type: 'else_if',
      matchType: 'and',
      rules: [],
    })
    setValue('parameters', nextParameters)
  }

  const removeCondition = (parameterIndex: number) => {
    const parameters = getValues('parameters')
    const nextParameters = [...parameters]
    nextParameters.splice(parameterIndex, 1)
    if (nextParameters.length > 0) {
      nextParameters[0] = { ...nextParameters[0], type: 'if' }
    }
    setValue('parameters', nextParameters)
  }

  const changeConditionMatchType = (parameterIndex: number) => {
    const current = getValues(`parameters.${parameterIndex}`)
    setValue(`parameters.${parameterIndex}.matchType`, current.matchType === 'and' ? 'or' : 'and')
  }

  // RULES
  const addRule = (variable: VariableOption, parameterIndex: number) => {
    const rules = getValues(`parameters.${parameterIndex}.rules`)
    const newRule: ConditionRule = {
      field: variable,
      operator: 'eq',
      value: undefined,
    }
    setValue(`parameters.${parameterIndex}.rules`, [...rules, newRule])
  }

  const removeRule = (parameterIndex: number, ruleIndex: number) => {
    const rules = getValues(`parameters.${parameterIndex}.rules`)
    const nextRules = [...rules]
    nextRules.splice(ruleIndex, 1)
    setValue(`parameters.${parameterIndex}.rules`, nextRules)
  }

  const updateRule = (parameterIndex: number, ruleIndex: number, rule: ConditionRule) => {
    setValue(`parameters.${parameterIndex}.rules.${ruleIndex}`, rule)
  }

  return {
    addCondition,
    removeCondition,
    changeConditionMatchType,
    addRule,
    removeRule,
    updateRule,
  }
}
