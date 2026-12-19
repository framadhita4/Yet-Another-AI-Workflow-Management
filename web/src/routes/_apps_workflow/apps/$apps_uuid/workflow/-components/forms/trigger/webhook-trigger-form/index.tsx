import type { HttpMethod } from '#/lib/workflow/types/enums'
import type {
  WebhookTriggerNodeData,
  WebhookTriggerParameters,
} from '#/lib/workflow/types/nodes/trigger'

import type { NodeConfigFormProps } from '../../types'
import { triggerFieldClass } from '../trigger-input-editor'

const methodOptions: Array<HttpMethod> = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

export function WebhookTriggerForm({
  nodeId,
  nodeData,
  updateNodeData,
}: NodeConfigFormProps<WebhookTriggerNodeData>) {
  function update(patch: Partial<WebhookTriggerParameters>) {
    updateNodeData(nodeId, { ...nodeData, parameters: { ...nodeData.parameters, ...patch } })
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Start from an incoming webhook. Use the test panel to preview a sample JSON payload.
      </p>
      <label className="flex flex-col gap-1 text-xs">
        Method
        <select
          className={triggerFieldClass}
          value={nodeData.parameters.method}
          onChange={(e) => update({ method: e.target.value as HttpMethod })}
        >
          {methodOptions.map((method) => (
            <option key={method} value={method}>
              {method}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        Webhook URL
        <input
          className={triggerFieldClass}
          value={nodeData.parameters.webhookUrl}
          onChange={(e) => update({ webhookUrl: e.target.value })}
        />
      </label>
      <p className="text-muted-foreground text-xs">
        The incoming body is available as <code>payload</code> in downstream nodes. This setting
        does not provision a live endpoint.
      </p>
    </div>
  )
}
