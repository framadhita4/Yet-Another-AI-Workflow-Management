import { useState } from 'react'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import type { WebhookTriggerNodeData } from '#/lib/workflow/types/nodes/trigger'

import { TriggerInputEditor } from './trigger-input-editor'
import { WebhookTriggerForm } from './webhook-trigger-form'

afterEach(cleanup)

it('preserves workflow inputs while changing webhook settings', () => {
  let saved: WebhookTriggerNodeData
  function Settings() {
    const [data, setData] = useState<WebhookTriggerNodeData>({
      id: 'node_webhook',
      type: 'webhook_trigger',
      label: 'Webhook',
      inputs: [],
      outputs: [],
      parameters: { method: 'POST', webhookUrl: 'https://example.com/webhook' },
    })
    saved = data
    return (
      <>
        <WebhookTriggerForm
          nodeId={data.id}
          nodeData={data}
          updateNodeData={(_, next) => setData(next)}
          passedVariables={[]}
        />
        <TriggerInputEditor
          inputs={data.parameters.inputVariables ?? []}
          onChange={(inputVariables) =>
            setData({ ...data, parameters: { ...data.parameters, inputVariables } })
          }
        />
      </>
    )
  }
  render(<Settings />)
  fireEvent.click(screen.getByRole('button', { name: 'Add input' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'customer' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Webhook URL' }), {
    target: { value: 'https://example.com/new-webhook' },
  })
  fireEvent.change(screen.getByRole('combobox', { name: 'Method' }), { target: { value: 'PUT' } })
  expect(saved!.parameters).toEqual({
    method: 'PUT',
    webhookUrl: 'https://example.com/new-webhook',
    inputVariables: [{ name: 'customer', type: 'string', required: true }],
  })
})
