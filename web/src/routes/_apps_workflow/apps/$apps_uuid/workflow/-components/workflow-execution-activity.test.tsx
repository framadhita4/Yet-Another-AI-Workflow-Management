import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import type { WorkflowExecutionEvent } from '#/services/workflows/executeWorkflow'

import { aggregateNodeExecutions, WorkflowExecutionActivity } from './workflow-execution-activity'

function makeNode(id: string, label: string, type: string): WorkflowRfNode {
  return {
    id,
    type,
    position: { x: 0, y: 0 },
    data: {
      label,
      type: type as any,
      parameters: {},
    } as any,
  }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('WorkflowExecutionActivity', () => {
  it('renders idle empty state when events are empty', () => {
    render(<WorkflowExecutionActivity events={[]} busy={false} status="" nodes={[]} />)
    expect(screen.getByText('No execution activity yet')).toBeTruthy()
    expect(screen.getByText('Idle')).toBeTruthy()
  })

  it('renders starting execution message when busy and events are empty', () => {
    render(
      <WorkflowExecutionActivity
        events={[]}
        busy={true}
        status="Preparing workflow nodes..."
        nodes={[]}
      />,
    )
    expect(screen.getByText('Starting execution…')).toBeTruthy()
    expect(screen.getByText('Preparing workflow nodes...')).toBeTruthy()
  })

  it('correctly aggregates node executions and displays inputs and outputs', () => {
    const nodes = [
      makeNode('trigger-1', 'Start Trigger', 'manual_trigger'),
      makeNode('llm-1', 'AI Generator', 'llm_processor'),
    ]

    const events: Array<WorkflowExecutionEvent> = [
      {
        step: 0,
        event_type: 'Started',
        message: 'Workflow execution started',
      },
      {
        step: 1,
        event_type: 'WorkerStarted',
        worker_id: 'trigger-1',
        inputs: { query: 'test query' },
      },
      {
        step: 2,
        event_type: 'WorkerCompleted',
        worker_id: 'trigger-1',
        inputs: { query: 'test query' },
        outputs: { port_out: 'test query' },
      },
      {
        step: 3,
        event_type: 'WorkerStarted',
        worker_id: 'llm-1',
        inputs: { port_prompt: 'test query', model: 'gpt-4o' },
      },
      {
        step: 4,
        event_type: 'AssistantMessage',
        worker_id: 'llm-1',
        message: 'Here is the generated answer',
      },
      {
        step: 5,
        event_type: 'WorkerCompleted',
        worker_id: 'llm-1',
        inputs: { port_prompt: 'test query', model: 'gpt-4o' },
        outputs: { port_response: 'Here is the generated answer' },
      },
      {
        step: 6,
        event_type: 'Finished',
        message: 'Workflow execution complete',
      },
    ]

    render(
      <WorkflowExecutionActivity
        events={events}
        busy={false}
        status="Execution complete"
        nodes={nodes}
        triggerNodeId="trigger-1"
      />,
    )

    // Node labels should be visible
    expect(screen.getByText('Start Trigger')).toBeTruthy()
    expect(screen.getByText('AI Generator')).toBeTruthy()

    // Status badges should be Success/Completed
    expect(screen.getAllByText('Success').length).toBe(2)
    expect(screen.getByText('Completed')).toBeTruthy()

    // Inputs and outputs should be shown
    expect(screen.getByText('query')).toBeTruthy()
    expect(screen.getByText('model')).toBeTruthy()
    expect(screen.getByText('port_prompt')).toBeTruthy()
    expect(screen.getByText('port_response')).toBeTruthy()
    expect(screen.getByText('gpt-4o')).toBeTruthy()

    // Assistant response callout
    expect(screen.getByText('Assistant response')).toBeTruthy()
    expect(screen.getAllByText('Here is the generated answer').length).toBeGreaterThanOrEqual(1)
  })

  it('renders failed node status and execution error correctly', () => {
    const nodes = [makeNode('calc-1', 'Calculator', 'code_executor')]

    const events: Array<WorkflowExecutionEvent> = [
      {
        step: 1,
        event_type: 'WorkerStarted',
        worker_id: 'calc-1',
        inputs: { port_in: 0 },
      },
      {
        step: 2,
        event_type: 'WorkerFailed',
        worker_id: 'calc-1',
        message: 'Division by zero error',
        inputs: { port_in: 0 },
      },
    ]

    render(
      <WorkflowExecutionActivity
        events={events}
        busy={false}
        status="Execution failed"
        nodes={nodes}
      />,
    )

    expect(screen.getByText('Calculator')).toBeTruthy()
    expect(screen.getAllByText('Failed').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Execution error')).toBeTruthy()
    expect(screen.getByText('Division by zero error')).toBeTruthy()
  })

  it('allows collapsing and expanding node cards', () => {
    const nodes = [makeNode('trigger-1', 'Start Trigger', 'manual_trigger')]
    const events: Array<WorkflowExecutionEvent> = [
      {
        step: 1,
        event_type: 'WorkerCompleted',
        worker_id: 'trigger-1',
        inputs: { sample: 'value' },
        outputs: { result: 'done' },
      },
    ]

    render(<WorkflowExecutionActivity events={events} busy={false} status="" nodes={nodes} />)

    // Initially expanded
    expect(screen.getByText('sample')).toBeTruthy()

    // Click header to collapse
    fireEvent.click(screen.getByRole('button', { name: /#1/ }))
    expect(screen.queryByText('sample')).toBeNull()

    // Click again to expand
    fireEvent.click(screen.getByRole('button', { name: /#1/ }))
    expect(screen.getByText('sample')).toBeTruthy()
  })

  it('supports fallback to trigger inputs when event has no inputs', () => {
    const nodes = [makeNode('trigger-1', 'Trigger', 'manual_trigger')]
    const events: Array<WorkflowExecutionEvent> = [
      {
        step: 1,
        event_type: 'WorkerCompleted',
        worker_id: 'trigger-1',
        outputs: { result: 'ok' },
      },
    ]

    const executions = aggregateNodeExecutions(events, nodes, 'trigger-1', {
      fallback_key: 'fallback_val',
    })

    expect(executions[0].inputs).toEqual({ fallback_key: 'fallback_val' })
  })
})
