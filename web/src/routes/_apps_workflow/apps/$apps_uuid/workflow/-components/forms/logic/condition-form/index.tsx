import { memo, useEffect } from 'react'

import { PlusIcon, RefreshCcwIcon, Trash2Icon } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { VariablePicker } from '#/components/ui/form/variable-input/variable-picker'
import Separator from '#/components/ui/layout/separator'
import { Typography } from '#/components/ui/typography'
import type { PortId } from '#/lib/workflow/types/ids'
import type { ConditionNodeData } from '#/lib/workflow/types/nodes/logic'
import type { HandlePort } from '#/lib/workflow/types/ports'

import type { NodeConfigFormProps } from '../../types'
import { useConditionFormOperation } from './-utils/condition-form.helper'
import type { ConditionFormValues } from './-utils/condition-form.schema'
import ConditionOpeartorRule from './condition-operator-rule'

function ConditionForm({
  nodeId,
  nodeData,
  updateNodeData,
  passedVariables,
}: NodeConfigFormProps<ConditionNodeData>) {
  const form = useForm<ConditionFormValues>({
    defaultValues: { parameters: nodeData.parameters },
  })

  const { control, watch } = form

  // Sync RHF → ReactFlow (ConditionNodeData.parameters is the array itself)
  useEffect(() => {
    const subscription = watch((value) => {
      if (value.parameters) {
        const nextParameters = value.parameters as ConditionNodeData['parameters']
        updateNodeData(nodeId, (prev) => {
          const outputs: Array<HandlePort> = nextParameters.map((param, index) => {
            if (prev.outputs.length && prev.outputs[index]) {
              return prev.outputs[index]
            }
            const id: PortId =
              param.type === 'if'
                ? 'port_true'
                : param.type === 'else'
                  ? 'port_false'
                  : `port_${param.type}_${index}`
            return { id, label: param.type, dataType: 'json' }
          })
          return {
            ...prev,
            parameters: nextParameters,
            outputs,
          }
        })
      }
    })
    return () => subscription.unsubscribe()
  }, [watch, updateNodeData, nodeId])

  const {
    addCondition,
    removeCondition,
    addRule,
    removeRule,
    updateRule,
    changeConditionMatchType,
  } = useConditionFormOperation(form)

  const parameters = useWatch({ control, name: 'parameters' })

  return parameters.map((parameter, parameterIndex) => (
    <div className="relative mb-4 flex gap-6" key={parameter.type}>
      {parameterIndex !== parameters.length - 1 && (
        <Separator orientation="vertical" className="absolute top-9 left-4.25 h-full" />
      )}

      <div className="border-primary bg-background relative z-10 flex size-9 items-center justify-center border">
        <Typography
          variant="body2"
          className="text-primary text-center text-xs font-medium uppercase"
        >
          {parameter.type.replaceAll('_', ' ')}
        </Typography>
      </div>
      <div className="flex flex-1 flex-col gap-2">
        {parameter.rules.length > 0 && (
          <div className="relative flex flex-col gap-2">
            {parameter.rules.length > 1 && (
              <div className="border-foreground/20 absolute top-1/2 -left-4 h-3/4 w-4 -translate-y-1/2 overflow-visible border border-r-0">
                <Button
                  className="absolute top-1/2 left-0 h-fit w-fit! -translate-x-[85%] -translate-y-1/2 p-1 uppercase"
                  variant="secondary"
                  size="xs"
                  endIcon={<RefreshCcwIcon className="size-3" />}
                  onClick={() => changeConditionMatchType(parameterIndex)}
                >
                  {parameter.matchType}
                </Button>
              </div>
            )}

            {parameter.rules.map((rule, ruleIndex) => (
              <ConditionOpeartorRule
                rule={rule}
                updateRule={updateRule}
                removeRule={removeRule}
                passedVariables={passedVariables}
                parameterIndex={parameterIndex}
                ruleIndex={ruleIndex}
              />
            ))}
          </div>
        )}
        {parameter.type !== 'else' && (
          <div className="flex w-full justify-between">
            <VariablePicker
              variables={passedVariables}
              onSelect={(variable) => addRule(variable, parameterIndex)}
              trigger={
                <Button
                  className="w-fit"
                  variant="ghost"
                  size="xs"
                  startIcon={<PlusIcon className="size-4" />}
                >
                  Add Rule
                </Button>
              }
            />

            {parameters.length > 2 && (
              <Button
                className="mr-7 w-fit"
                variant="ghost"
                color="destructive"
                size="xs"
                startIcon={<Trash2Icon className="size-4" />}
                onClick={() => removeCondition(parameterIndex)}
              >
                Remove
              </Button>
            )}
          </div>
        )}
        {parameter.type === 'else' && (
          <Typography variant="caption" className="my-auto">
            Used when all other conditions are false.
          </Typography>
        )}
        {parameterIndex !== parameters.length - 1 && (
          <Separator orientation="horizontal" className="mt-2 w-full" />
        )}
        {parameterIndex === parameters.length - 2 && (
          <Button
            size="sm"
            className="mt-2 justify-start"
            startIcon={<PlusIcon className="size-4" />}
            onClick={() => addCondition()}
          >
            ELSE IF
          </Button>
        )}
      </div>
    </div>
  ))
}

const ConditionFormMemo = memo(ConditionForm)
export { ConditionFormMemo as ConditionForm }
