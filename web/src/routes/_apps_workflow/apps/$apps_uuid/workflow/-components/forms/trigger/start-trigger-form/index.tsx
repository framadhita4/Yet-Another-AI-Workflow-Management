import type { ManualTriggerNodeData } from '#/lib/workflow/types/nodes/trigger'

import type { NodeConfigFormProps } from '../../types'

export function ManualTriggerForm(_props: NodeConfigFormProps<ManualTriggerNodeData>) {
  return (
    <p className="text-muted-foreground text-sm">
      Start this workflow from the test panel. Add any inputs below; the panel will ask for their
      values before starting.
    </p>
  )
}
