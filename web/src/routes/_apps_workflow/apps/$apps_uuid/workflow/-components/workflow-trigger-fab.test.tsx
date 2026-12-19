import type { ReactNode } from 'react'

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getTemplateByType } from '#/lib/workflow/node-templates'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import type { WorkflowExecuteParams } from '#/services/workflows/executeWorkflow'
import { executeWorkflowStream } from '#/services/workflows/executeWorkflow'

import { WorkflowTriggerFab } from './workflow-trigger-fab'

vi.mock('@xyflow/react', () => ({
  Panel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
vi.mock('#/services/workflows/executeWorkflow', () => ({ executeWorkflowStream: vi.fn() }))
const execute = vi.mocked(executeWorkflowStream)

function node(
  type: 'chat_trigger' | 'manual_trigger' | 'webhook_trigger' | 'llm_processor',
  id: string,
): WorkflowRfNode {
  return { id, type, position: { x: 0, y: 0 }, data: getTemplateByType(type)!.createData(id) }
}

function setup(trigger: WorkflowRfNode, extraTriggers: Array<WorkflowRfNode> = []) {
  const llm = node('llm_processor', 'llm')
  return render(
    <WorkflowTriggerFab
      appId="app"
      nodes={[trigger, ...extraTriggers, llm]}
      edges={[trigger, ...extraTriggers].map((item) => ({
        id: item.id,
        source: item.id,
        target: 'llm',
      }))}
      onConfigure={vi.fn()}
    />,
  )
}

beforeEach(() => {
  execute.mockImplementation((params) => {
    params.onEvent({ step: 1, event_type: 'Finished', message: 'Execution complete' })
    params.onComplete()
    return Promise.resolve()
  })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('workflow trigger panel', () => {
  it('guides workflows with no trigger instead of offering unrelated actions', () => {
    render(<WorkflowTriggerFab appId="app" nodes={[]} edges={[]} onConfigure={vi.fn()} />)
    expect(screen.getByText(/Add a Manual, Chat or Webhook Trigger/)).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('validates manual inputs and sends typed values with the selected node', async () => {
    const trigger = node('manual_trigger', 'manual')
    if (trigger.data.type !== 'manual_trigger') throw new Error('Unexpected type')
    trigger.data.parameters.inputVariables = [{ name: 'count', type: 'number', required: true }]
    setup(trigger)
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Test workflow' }))
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Run workflow' }))
    expect(await screen.findByText('This input is required.')).toBeTruthy()
    expect(execute).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole<HTMLTextAreaElement>('textbox', { name: /inputs.count/ }), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Run workflow' }))
    await waitFor(() => expect(execute).toHaveBeenCalledOnce())
    expect(execute.mock.calls[0][0]).toMatchObject({
      triggerType: 'manual',
      triggerNodeId: 'manual',
      inputs: { count: 0 },
    })
  })

  it('keeps memory per trigger and resets it with a new conversation', async () => {
    const chat = node('chat_trigger', 'chat')
    if (chat.data.type !== 'chat_trigger') throw new Error('Unexpected type')
    chat.data.parameters.memory = { enabled: true, maxMessages: 1 }
    setup(chat, [node('chat_trigger', 'other-chat')])
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Test chat' }))
    const send = async (message: string) => {
      fireEvent.change(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' }), {
        target: { value: message },
      })
      fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Send message' }))
      await waitFor(() =>
        expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' }).value).toBe(
          '',
        ),
      )
    }
    await send('First')
    await send('Second')
    expect(execute.mock.calls[1][0].chatHistory).toEqual([{ role: 'user', content: 'First' }])
    const session = execute.mock.calls[1][0].sessionId
    fireEvent.change(screen.getByRole('combobox', { name: 'Starting point' }), {
      target: { value: 'other-chat' },
    })
    await send('Separate conversation')
    expect(execute.mock.calls[2][0].chatHistory).toEqual([])
    expect(execute.mock.calls[2][0].sessionId).not.toBe(session)
    fireEvent.change(screen.getByRole('combobox', { name: 'Starting point' }), {
      target: { value: 'chat' },
    })
    await send('Third')
    expect(execute.mock.calls[3][0].chatHistory).toEqual([{ role: 'user', content: 'Second' }])
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'New conversation' }))
    await send('Fresh')
    expect(execute.mock.calls[4][0].chatHistory).toEqual([])
    expect(execute.mock.calls[4][0].sessionId).not.toBe(session)
  })

  it('validates webhook payloads before executing the workflow', async () => {
    setup(node('webhook_trigger', 'webhook'))
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Test webhook' }))
    fireEvent.change(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: /Sample webhook payload/ }),
      {
        target: { value: '{' },
      },
    )
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Run workflow' }))
    expect(
      await screen.findByText('Enter a valid JSON object for the webhook payload.'),
    ).toBeTruthy()
    expect(execute).not.toHaveBeenCalled()
    fireEvent.change(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: /Sample webhook payload/ }),
      {
        target: { value: '{"customer":"Ada"}' },
      },
    )
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Run workflow' }))
    await waitFor(() => expect(execute).toHaveBeenCalledOnce())
    expect(execute.mock.calls[0][0]).toMatchObject({
      triggerNodeId: 'webhook',
      webhookPayload: { customer: 'Ada' },
    })
  })

  it('prevents duplicate requests and preserves the message after an execution error', async () => {
    let complete!: () => void
    let pending!: WorkflowExecuteParams
    execute.mockImplementation((params) => {
      pending = params
      return new Promise((resolve) => {
        complete = resolve
      })
    })
    setup(node('chat_trigger', 'chat'))
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Test chat' }))
    fireEvent.change(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' }), {
      target: { value: 'Keep this draft' },
    })
    fireEvent.click(screen.getByRole<HTMLButtonElement>('button', { name: 'Send message' }))
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Running…' }).disabled).toBe(true)
    fireEvent.keyDown(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' }), {
      key: 'Enter',
      ctrlKey: true,
    })
    expect(execute).toHaveBeenCalledOnce()
    pending.onError(new Error('Connection failed'))
    complete()
    expect(await screen.findByText('Connection failed')).toBeTruthy()
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' }).value).toBe(
      'Keep this draft',
    )
  })
})
