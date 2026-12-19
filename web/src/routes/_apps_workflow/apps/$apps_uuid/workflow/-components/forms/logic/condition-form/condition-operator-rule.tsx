import { Trash2Icon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import type { VariableOption } from '#/components/ui/form/variable-input'
import { VariableInput } from '#/components/ui/form/variable-input'
import { VariablePicker } from '#/components/ui/form/variable-input/variable-picker'
import Separator from '#/components/ui/layout/separator'
import type { ConditionOperator } from '#/lib/workflow/types/enums'
import type { ConditionRule } from '#/lib/workflow/types/nodes/logic'

import ConditionOperatorSelect from './condition-operator-select'

interface Props {
  rule: ConditionRule
  updateRule: (parameterIndex: number, ruleIndex: number, rule: ConditionRule) => void
  removeRule: (parameterIndex: number, ruleIndex: number) => void
  passedVariables: Array<VariableOption>
  parameterIndex: number
  ruleIndex: number
}

const ConditionOpeartorRule = ({
  rule,
  updateRule,
  removeRule,
  passedVariables,
  parameterIndex,
  ruleIndex,
}: Props) => {
  return (
    <div className="relative z-10 flex w-full gap-2">
      <VariableInput
        className="w-full"
        onChange={(value) => updateRule(parameterIndex, ruleIndex, { ...rule, value: value })}
        value={rule.value ?? ''}
        variables={passedVariables}
        hideInsertButton
        placeholder="Value..."
        customToolbar={
          <div className="w-full">
            <div className="flex w-full justify-between">
              <VariablePicker
                variables={passedVariables}
                onSelect={(variable) =>
                  updateRule(parameterIndex, ruleIndex, { ...rule, field: variable })
                }
                variable={rule.field}
                slotProps={{
                  trigger: {
                    className: 'mt-0 cursor-pointer -ml-1',
                  },
                }}
              />

              <ConditionOperatorSelect
                value={rule.operator}
                onValueChange={(value) =>
                  updateRule(parameterIndex, ruleIndex, {
                    ...rule,
                    operator: value as ConditionOperator,
                  })
                }
              />
            </div>
            <Separator orientation="horizontal" className="mt-2 -ml-1 w-full" />
          </div>
        }
      />

      <Button
        className="mt-1 size-5"
        variant="ghost"
        size="icon-sm"
        color="destructive"
        onClick={() => removeRule(parameterIndex, ruleIndex)}
      >
        <Trash2Icon />
      </Button>
    </div>
  )
}

export default ConditionOpeartorRule
