import { Plus, Trash2 } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { parseTriggerInputs, workflowInputSchema } from '#/lib/workflow/trigger-inputs'
import type { WorkflowInput } from '#/lib/workflow/types/nodes/trigger'

export const triggerFieldClass =
  'w-full border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

export function TriggerInputEditor({
  inputs,
  onChange,
}: {
  inputs: Array<WorkflowInput>
  onChange: (inputs: Array<WorkflowInput>) => void
}) {
  function update(index: number, patch: Partial<WorkflowInput>) {
    onChange(inputs.map((input, i) => (i === index ? { ...input, ...patch } : input)))
  }
  return (
    <section className="border-border flex flex-col gap-3 border-t pt-4">
      <div>
        <h3 className="text-sm font-semibold">Workflow inputs</h3>
        <p className="text-muted-foreground mt-1 text-xs">
          Define what someone must provide before starting. Use @{'{inputs.name}'} in downstream
          nodes. References without a definition are requested as required text.
        </p>
      </div>
      {inputs.map((input, index) => {
        const nameError =
          !workflowInputSchema.shape.name.safeParse(input.name).success ||
          inputs.some((other, i) => i !== index && other.name === input.name)
        const defaultError = input.defaultValue
          ? parseTriggerInputs([input], {}).errors[input.name]
          : undefined
        return (
          <div key={index} className="border-border flex flex-col gap-3 border p-3">
            <div className="flex items-end gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                Name
                <input
                  className={triggerFieldClass}
                  value={input.name}
                  onChange={(e) => update(index, { name: e.target.value })}
                  aria-invalid={nameError}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove input ${input.name}`}
                onClick={() => onChange(inputs.filter((_, i) => i !== index))}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
            {nameError && (
              <p role="alert" className="text-destructive text-xs">
                Use a unique name with letters, numbers and underscores; start with a letter or
                underscore.
              </p>
            )}
            <div className="grid grid-cols-2 items-end gap-3">
              <label className="flex flex-col gap-1 text-xs">
                Type
                <select
                  className={triggerFieldClass}
                  value={input.type}
                  onChange={(e) => update(index, { type: e.target.value as WorkflowInput['type'] })}
                >
                  <option value="string">Text</option>
                  <option value="number">Number</option>
                  <option value="boolean">Boolean</option>
                  <option value="json">JSON</option>
                </select>
              </label>
              <label className="flex items-center gap-2 py-2 text-xs">
                <input
                  type="checkbox"
                  checked={input.required}
                  onChange={(e) => update(index, { required: e.target.checked })}
                />
                Required
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs">
              Default value (optional)
              <input
                className={triggerFieldClass}
                value={input.defaultValue ?? ''}
                onChange={(e) => update(index, { defaultValue: e.target.value })}
                aria-invalid={Boolean(defaultError)}
              />
            </label>
            {defaultError && (
              <p role="alert" className="text-destructive text-xs">
                {defaultError}
              </p>
            )}
          </div>
        )
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          let index = inputs.length + 1
          while (inputs.some((input) => input.name === `input_${index}`)) index++
          onChange([...inputs, { name: `input_${index}`, type: 'string', required: true }])
        }}
      >
        <Plus className="size-4" />
        Add input
      </Button>
    </section>
  )
}
