import { Controller, useWatch } from 'react-hook-form'

import { Checkbox } from '#/components/ui/form/checkbox'
import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { NumberInput } from '#/components/ui/form/number-input'
import { Slider } from '#/components/ui/form/slider'
import { VariableInput } from '#/components/ui/form/variable-input'
import type { LlmProcessorNodeData } from '#/lib/workflow/types/nodes/processor'

import { useNodeForm } from '../../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../../types'
import { LlmProviderModelSelect } from './llm-provider-model-select'

export function LlmProcessorForm({
  nodeId,
  nodeData: d,
  updateNodeData,
  passedVariables,
}: NodeConfigFormProps<LlmProcessorNodeData>) {
  const { control } = useNodeForm<LlmProcessorNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: d.parameters,
  })

  const temperature = useWatch({ control, name: 'temperature' })
  const topP = useWatch({ control, name: 'topP' })
  const presencePenalty = useWatch({ control, name: 'presencePenalty' })
  const frequencyPenalty = useWatch({ control, name: 'frequencyPenalty' })

  return (
    <>
      <Controller
        control={control}
        name="provider"
        render={({ field: providerField }) => (
          <Controller
            control={control}
            name="model"
            render={({ field: modelField }) => (
              <LlmProviderModelSelect
                provider={providerField.value}
                model={modelField.value}
                onProviderChange={(provider) => {
                  providerField.onChange(provider)
                  modelField.onChange('')
                }}
                onModelChange={modelField.onChange}
              />
            )}
          />
        )}
      />

      <div className="flex flex-col gap-4 py-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="temperature">Temperature</Label>
            <span className="font-mono text-xs text-(--sea-ink-soft)">
              {temperature.toFixed(2)}
            </span>
          </div>
          <Slider control={control} name="temperature" min={0} max={2} step={0.01} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="topP">Top P</Label>
            <span className="font-mono text-xs text-(--sea-ink-soft)">
              {(topP ?? 1).toFixed(2)}
            </span>
          </div>
          <Slider control={control} name="topP" min={0} max={1} step={0.01} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="presencePenalty">Presence Penalty</Label>
            <span className="font-mono text-xs text-(--sea-ink-soft)">
              {(presencePenalty ?? 0).toFixed(2)}
            </span>
          </div>
          <Slider control={control} name="presencePenalty" min={-2} max={2} step={0.01} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="frequencyPenalty">Frequency Penalty</Label>
            <span className="font-mono text-xs text-(--sea-ink-soft)">
              {(frequencyPenalty ?? 0).toFixed(2)}
            </span>
          </div>
          <Slider control={control} name="frequencyPenalty" min={-2} max={2} step={0.01} />
        </div>

        <NumberInput
          control={control}
          name="maxTokens"
          label="Max Tokens"
          min={1}
          step={1}
          showControls={true}
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="stop">Stop Sequences</Label>
          <Controller
            control={control}
            name="stop"
            render={({ field }) => (
              <Input
                id="stop"
                value={field.value?.join(', ') ?? ''}
                onChange={(e) =>
                  field.onChange(
                    e.target.value ? e.target.value.split(',').map((s) => s.trim()) : undefined,
                  )
                }
                placeholder="Separate with commas (e.g. Stop1, Stop2)"
              />
            )}
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            control={control}
            name="responseFormat"
            id="jsonMode"
            // Special handling for responseFormat mapping to 'json_object' or 'text'
            // We still need a Controller if the mapping isn't 1:1 boolean
          />
          <Label htmlFor="jsonMode">JSON Mode (Deprecated - uses responseFormat)</Label>
        </div>

        <VariableInput
          control={control}
          name="systemPrompt"
          label="System Prompt"
          variables={passedVariables}
          placeholder="Optional"
          rows={3}
        />

        <VariableInput
          control={control}
          name="prompt"
          label="Prompt"
          variables={passedVariables}
          placeholder="Type your prompt here..."
          rows={3}
        />
      </div>
    </>
  )
}
