import { PlusIcon, RefreshCcwIcon } from 'lucide-react'
import { Controller, useWatch } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/form/checkbox'
import { Label } from '#/components/ui/form/label'
import { NumberInput } from '#/components/ui/form/number-input'
import { TextField } from '#/components/ui/form/text-input'
import { VariablePicker } from '#/components/ui/form/variable-input/variable-picker'
import Separator from '#/components/ui/layout/separator'
import { Typography } from '#/components/ui/typography'
import type { ConditionRule, LoopNodeData } from '#/lib/workflow/types/nodes/logic'

import { useNodeForm } from '../../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../../types'
import ConditionOpeartorRule from '../condition-form/condition-operator-rule'

export function LoopForm({
  nodeId,
  nodeData: d,
  updateNodeData,
  passedVariables,
}: NodeConfigFormProps<LoopNodeData>) {
  const { control, setValue } = useNodeForm<LoopNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: {
      ...d.parameters,
      maxIterations: d.parameters.maxIterations ?? 100,
    },
  })

  const terminationCondition = useWatch({ control, name: 'terminationCondition' })

  return (
    <>
      <TextField control={control} name="itemVariable" label="Item Variable" />

      <NumberInput
        control={control}
        name="maxIterations"
        label="Max Iterations"
        min={1}
        step={1}
        showControls
      />

      <div className="flex items-center gap-2 pt-1">
        <Checkbox control={control} name="parallel" id="parallel" />
        <Label htmlFor="parallel" className="cursor-pointer">
          Run iterations in parallel
        </Label>
      </div>

      <Separator orientation="horizontal" className="my-2" />
      <div className="flex flex-col gap-2">
        <Typography variant="body1" className="font-semibold">
          Termination Condition
        </Typography>
        <Typography variant="caption" className="mb-2 text-(--sea-ink-soft)">
          Optionally break the loop early if a condition is met.
        </Typography>

        {!terminationCondition ? (
          <Button
            variant="outline"
            className="w-full justify-start border-dashed"
            startIcon={<PlusIcon className="size-4" />}
            onClick={() =>
              setValue('terminationCondition', { type: 'if', matchType: 'and', rules: [] })
            }
          >
            Add Termination Condition
          </Button>
        ) : (
          <div className="bg-background flex flex-col gap-2 rounded-none border border-(--border) p-3">
            {terminationCondition.rules.length > 0 && (
              <div className="relative flex flex-col gap-2 pl-2">
                {terminationCondition.rules.length > 1 && (
                  <div className="border-foreground/20 absolute top-1/2 -left-2 h-3/4 w-3 -translate-y-1/2 overflow-visible border border-r-0">
                    <Button
                      className="absolute top-1/2 left-0 h-fit w-fit! -translate-x-[85%] -translate-y-1/2 p-1 uppercase"
                      variant="secondary"
                      size="xs"
                      endIcon={<RefreshCcwIcon className="size-3" />}
                      onClick={() =>
                        setValue(
                          'terminationCondition.matchType',
                          terminationCondition.matchType === 'and' ? 'or' : 'and',
                        )
                      }
                    >
                      {terminationCondition.matchType}
                    </Button>
                  </div>
                )}

                {terminationCondition.rules.map((rule, ruleIndex) => (
                  <ConditionOpeartorRule
                    key={ruleIndex}
                    rule={rule}
                    updateRule={(_, index, newRule) =>
                      setValue(`terminationCondition.rules.${index}`, newRule)
                    }
                    removeRule={(_, index) => {
                      const nextRules = [...terminationCondition.rules]
                      nextRules.splice(index, 1)
                      setValue('terminationCondition.rules', nextRules)
                    }}
                    passedVariables={passedVariables}
                    parameterIndex={0}
                    ruleIndex={ruleIndex}
                  />
                ))}
              </div>
            )}

            <div className="mt-2 flex w-full items-center justify-between">
              <VariablePicker
                variables={passedVariables}
                onSelect={(variable) => {
                  const nextRules = [
                    ...terminationCondition.rules,
                    { field: variable, operator: 'eq', value: undefined } as ConditionRule,
                  ]
                  setValue('terminationCondition.rules', nextRules)
                }}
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

              <Button
                className="w-fit"
                variant="ghost"
                color="destructive"
                size="xs"
                onClick={() => setValue('terminationCondition', undefined)}
              >
                Remove Condition
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
