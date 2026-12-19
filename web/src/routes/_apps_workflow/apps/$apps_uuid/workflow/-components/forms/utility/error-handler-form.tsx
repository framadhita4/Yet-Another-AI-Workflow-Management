import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Typography } from '#/components/ui/typography'
import type { ErrorHandlerNodeData } from '#/lib/workflow/types/nodes/utility'

import { useNodeForm } from '../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../types'

export function ErrorHandlerForm({
  nodeId,
  nodeData,
  updateNodeData,
}: NodeConfigFormProps<ErrorHandlerNodeData>) {
  const { control } = useNodeForm<ErrorHandlerNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: {
      ...nodeData.parameters,
      retryCount: nodeData.parameters.retryCount ?? 0,
      retryDelay: nodeData.parameters.retryDelay ?? 0,
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded border border-(--line) bg-(--muted)/40 p-3">
        <Typography variant="body2" className="font-medium text-(--sea-ink)">
          Handle execution errors
        </Typography>
        <Typography variant="caption" className="mt-1 block text-(--sea-ink-soft)">
          Configure which failures this node catches and how often the failed operation is retried.
        </Typography>
      </div>

      <div className="flex flex-col gap-2">
        <Select control={control} name="scope" label="Scope">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select an error scope" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="previous">Previous node</SelectItem>
            <SelectItem value="branch">Current branch</SelectItem>
            <SelectItem value="workflow">Entire workflow</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <NumberInput
        control={control}
        name="retryCount"
        label="Retry Count"
        description="Number of retry attempts before continuing through the handled output."
        min={0}
        step={1}
        showControls
      />

      <NumberInput
        control={control}
        name="retryDelay"
        label="Retry Delay (ms)"
        description="Delay between retry attempts in milliseconds."
        min={0}
        step={100}
        showControls
      />
    </div>
  )
}
