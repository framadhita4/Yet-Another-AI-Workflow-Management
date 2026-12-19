import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { VariableInput } from '#/components/ui/form/variable-input'
import { Typography } from '#/components/ui/typography'
import type { ResponseNodeData } from '#/lib/workflow/types/nodes/utility'

import { useNodeForm } from '../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../types'

export function ResponseForm({
  nodeId,
  nodeData,
  updateNodeData,
  passedVariables,
}: NodeConfigFormProps<ResponseNodeData>) {
  const { control } = useNodeForm<ResponseNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: nodeData.parameters,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded border border-(--line) bg-(--muted)/40 p-3">
        <Typography variant="body2" className="font-medium text-(--sea-ink)">
          Response Output
        </Typography>
        <Typography variant="caption" className="mt-1 block text-(--sea-ink-soft)">
          Specifies the output returned by this workflow branch. In chat workflows, this emits the
          assistant reply. In webhook or API triggers, it formats the final response payload.
        </Typography>
      </div>

      <div className="flex flex-col gap-2">
        <VariableInput
          control={control}
          name="response"
          label="Response Template"
          variables={passedVariables}
          placeholder="Enter text or reference variables like @{llm:port_response}… Leave empty to pass through input."
          rows={5}
        />
        <Typography variant="caption" className="text-[11px] text-(--sea-ink-soft)">
          You can reference upstream variables with{' '}
          <code className="font-mono text-xs">@&#123;node:port&#125;</code> or pass raw data
          directly via the input handle.
        </Typography>
      </div>

      <div className="flex flex-col gap-2">
        <Select control={control} name="format" label="Format">
          <SelectTrigger>
            <SelectValue placeholder="Select output format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">Plain Text</SelectItem>
            <SelectItem value="json">JSON</SelectItem>
            <SelectItem value="markdown">Markdown</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <NumberInput
          control={control}
          name="statusCode"
          label="HTTP Status Code"
          min={100}
          max={599}
          step={1}
          showControls={true}
        />
      </div>
    </div>
  )
}
