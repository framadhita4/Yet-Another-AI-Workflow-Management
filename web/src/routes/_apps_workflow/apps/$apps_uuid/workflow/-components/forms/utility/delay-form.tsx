import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Typography } from '#/components/ui/typography'
import type { DelayNodeData } from '#/lib/workflow/types/nodes/utility'

import { useNodeForm } from '../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../types'

export function DelayForm({
  nodeId,
  nodeData,
  updateNodeData,
}: NodeConfigFormProps<DelayNodeData>) {
  const { control } = useNodeForm<DelayNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: nodeData.parameters,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded border border-(--line) bg-(--muted)/40 p-3">
        <Typography variant="body2" className="font-medium text-(--sea-ink)">
          Pause execution
        </Typography>
        <Typography variant="caption" className="mt-1 block text-(--sea-ink-soft)">
          Wait for the configured duration, then pass the input to the next node unchanged.
        </Typography>
      </div>

      <NumberInput
        control={control}
        name="duration"
        label="Duration"
        min={0}
        step={1}
        showControls
      />

      <div className="flex flex-col gap-2">
        <Select control={control} name="unit" label="Unit">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a time unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ms">Milliseconds</SelectItem>
            <SelectItem value="seconds">Seconds</SelectItem>
            <SelectItem value="minutes">Minutes</SelectItem>
            <SelectItem value="hours">Hours</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
