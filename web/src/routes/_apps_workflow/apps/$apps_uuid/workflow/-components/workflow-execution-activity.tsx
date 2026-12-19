import { useState } from 'react'

import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleSlash,
  Copy,
  Loader2,
  Trash2,
} from 'lucide-react'

import { Button } from '#/components/ui/button'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import type { WorkflowExecutionEvent } from '#/services/workflows/executeWorkflow'

export interface NodeExecution {
  id: string
  nodeId: string
  label: string
  type: string
  status: 'running' | 'completed' | 'failed' | 'skipped'
  inputs?: Record<string, unknown> | null
  outputs?: Record<string, unknown> | null
  error?: string | null
  message?: string | null
  assistantMessage?: string | null
  step: number
  events: Array<WorkflowExecutionEvent>
}

export function aggregateNodeExecutions(
  events: Array<WorkflowExecutionEvent>,
  nodes: Array<WorkflowRfNode>,
  triggerNodeId?: string,
  triggerInputs?: Record<string, unknown>,
): Array<NodeExecution> {
  const executions: Array<NodeExecution> = []
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))

  for (const event of events) {
    const workerId = event.worker_id
    if (!workerId) continue

    const rfNode = nodeMap.get(workerId)
    const label = rfNode?.data.label ?? workerId
    const type = rfNode?.data.type ?? 'unknown'

    let exec = executions.find((e) => e.nodeId === workerId && e.status === 'running')

    if (!exec) {
      const isCompleted = event.event_type === 'WorkerCompleted'
      const isFailed = event.event_type === 'WorkerFailed'
      const isSkipped = event.event_type === 'WorkerSkipped'
      const status: NodeExecution['status'] = isSkipped
        ? 'skipped'
        : isFailed
          ? 'failed'
          : isCompleted
            ? 'completed'
            : 'running'

      const isTriggerNode = workerId === triggerNodeId
      const inputs = event.inputs ?? (isTriggerNode ? triggerInputs : undefined)

      exec = {
        id: `${workerId}-${event.step}`,
        nodeId: workerId,
        label,
        type,
        status,
        inputs: inputs ?? null,
        outputs: event.outputs ?? null,
        error: isFailed ? (event.message ?? 'Node execution failed') : null,
        message: event.message ?? null,
        assistantMessage: event.event_type === 'AssistantMessage' ? (event.message ?? null) : null,
        step: event.step,
        events: [event],
      }
      executions.push(exec)
    } else {
      exec.events.push(event)
      if (event.inputs && !exec.inputs) {
        exec.inputs = event.inputs
      }
      if (event.outputs) {
        exec.outputs = event.outputs
      }
      if (event.event_type === 'AssistantMessage' && event.message) {
        exec.assistantMessage = event.message
      }
      if (event.event_type === 'WorkerCompleted') {
        exec.status = 'completed'
        if (event.message) exec.message = event.message
      } else if (event.event_type === 'WorkerFailed') {
        exec.status = 'failed'
        exec.error = event.message ?? 'Node execution failed'
      } else if (event.event_type === 'WorkerSkipped') {
        exec.status = 'skipped'
        if (event.message) exec.message = event.message
      }
    }
  }

  return executions
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="text-muted-foreground hover:text-foreground h-5 px-1.5 font-mono text-[11px]"
      onClick={handleCopy}
      title="Copy payload"
    >
      {copied ? <Check className="text-success mr-1 size-3" /> : <Copy className="mr-1 size-3" />}
      {copied ? 'Copied' : label}
    </Button>
  )
}

function KeyValueViewer({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data)
  if (entries.length === 0) {
    return <span className="text-muted-foreground text-xs italic">No data</span>
  }

  return (
    <div className="border-border bg-muted/20 divide-border/50 divide-y border font-mono text-xs">
      {entries.map(([key, value]) => {
        const isObject = typeof value === 'object' && value !== null
        const formatted = isObject ? JSON.stringify(value, null, 2) : String(value)
        const isMultiline = isObject || (typeof value === 'string' && value.includes('\n'))

        return (
          <div key={key} className="flex flex-col gap-1 p-2 sm:flex-row sm:items-start sm:gap-4">
            <span className="text-muted-foreground shrink-0 truncate font-medium select-none sm:w-28">
              {key}
            </span>
            {isMultiline ? (
              <pre className="text-foreground flex-1 overflow-x-auto text-[11px] leading-relaxed break-all whitespace-pre-wrap">
                {formatted}
              </pre>
            ) : (
              <span className="text-foreground flex-1 text-[11px] break-all">{formatted}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function WorkflowExecutionActivity({
  events,
  busy,
  status,
  nodes,
  triggerNodeId,
  triggerInputs,
  onClear,
}: {
  events: Array<WorkflowExecutionEvent>
  busy: boolean
  status: string
  nodes: Array<WorkflowRfNode>
  triggerNodeId?: string
  triggerInputs?: Record<string, unknown>
  onClear?: () => void
}) {
  const executions = aggregateNodeExecutions(events, nodes, triggerNodeId, triggerInputs)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const isExpanded = (id: string) => expandedIds[id] ?? true

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !isExpanded(id),
    }))
  }

  const toggleAll = () => {
    const allExpanded = executions.every((e) => isExpanded(e.id))
    const next: Record<string, boolean> = {}
    for (const e of executions) {
      next[e.id] = !allExpanded
    }
    setExpandedIds(next)
  }

  const completedCount = executions.filter((e) => e.status === 'completed').length
  const failedCount = executions.filter((e) => e.status === 'failed').length

  return (
    <div className="bg-background flex h-full flex-col overflow-hidden">
      {/* Activity Top Bar */}
      <div className="border-border bg-background flex shrink-0 items-center justify-between border-b px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Activity
          </span>
          {executions.length > 0 && (
            <span className="text-muted-foreground font-mono text-xs">({executions.length})</span>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {busy ? (
            <div className="text-muted-foreground flex items-center gap-1.5">
              <Loader2 className="text-primary size-3 animate-spin" />
              <span>Running…</span>
            </div>
          ) : failedCount > 0 ? (
            <div className="text-destructive flex items-center gap-1.5 font-medium">
              <span className="bg-destructive size-1.5 rounded-full" />
              <span>Failed</span>
            </div>
          ) : completedCount > 0 ? (
            <div className="text-success flex items-center gap-1.5 font-medium">
              <span className="bg-success size-1.5 rounded-full" />
              <span>Completed</span>
            </div>
          ) : (
            <span className="text-muted-foreground">Idle</span>
          )}

          {executions.length > 0 && (
            <div className="border-border flex items-center gap-1 border-l pl-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-muted-foreground hover:text-foreground h-6 px-1.5 text-[11px]"
                onClick={toggleAll}
                title="Toggle all nodes"
                aria-label="Expand or collapse all nodes"
              >
                <ChevronsUpDown className="mr-1 size-3" />
                Toggle
              </Button>
              {onClear && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground hover:text-destructive h-6 px-1.5 text-[11px]"
                  onClick={onClear}
                  disabled={busy}
                  title="Clear activity log"
                  aria-label="Clear activity log"
                >
                  <Trash2 className="mr-1 size-3" />
                  Clear
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Activity List */}
      <div className="flex-1 overflow-y-auto">
        {executions.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            {busy ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="text-muted-foreground size-5 animate-spin" />
                <p className="text-foreground text-xs font-medium">Starting execution…</p>
                <p className="text-muted-foreground max-w-xs text-xs">
                  {status || 'Preparing workflow nodes and dependencies.'}
                </p>
              </div>
            ) : (
              <div className="text-muted-foreground flex flex-col items-center gap-1.5">
                <p className="text-foreground text-xs font-medium">No execution activity yet</p>
                <p className="max-w-xs text-xs">
                  Run the workflow using the controls on the left to inspect node execution, inputs,
                  and outputs here.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-border divide-y">
            {executions.map((nodeExec, index) => {
              const expanded = isExpanded(nodeExec.id)
              const inputKeys = nodeExec.inputs ? Object.keys(nodeExec.inputs) : []
              const outputKeys = nodeExec.outputs ? Object.keys(nodeExec.outputs) : []

              return (
                <div key={nodeExec.id} className="transition-colors">
                  {/* Node Row Header */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(nodeExec.id)}
                    className="hover:bg-muted/40 flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {expanded ? (
                        <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
                      ) : (
                        <ChevronRight className="text-muted-foreground size-3.5 shrink-0" />
                      )}

                      {nodeExec.status === 'completed' && (
                        <Check className="text-success size-3.5 shrink-0" />
                      )}
                      {nodeExec.status === 'running' && (
                        <Loader2 className="text-primary size-3.5 shrink-0 animate-spin" />
                      )}
                      {nodeExec.status === 'failed' && (
                        <AlertCircle className="text-destructive size-3.5 shrink-0" />
                      )}
                      {nodeExec.status === 'skipped' && (
                        <CircleSlash className="text-muted-foreground size-3.5 shrink-0" />
                      )}

                      <span className="text-muted-foreground font-mono text-[11px] font-medium">
                        #{index + 1}
                      </span>
                      <span className="text-foreground truncate text-xs font-medium">
                        {nodeExec.label}
                      </span>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {nodeExec.type}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <span
                        className={`text-[11px] ${
                          nodeExec.status === 'completed'
                            ? 'text-success'
                            : nodeExec.status === 'failed'
                              ? 'text-destructive'
                              : nodeExec.status === 'running'
                                ? 'text-primary font-medium'
                                : 'text-muted-foreground'
                        }`}
                      >
                        {nodeExec.status === 'completed'
                          ? 'Success'
                          : nodeExec.status === 'failed'
                            ? 'Failed'
                            : nodeExec.status === 'running'
                              ? 'Running'
                              : 'Skipped'}
                      </span>
                    </div>
                  </button>

                  {/* Expanded Inspector */}
                  {expanded && (
                    <div className="border-border/50 space-y-3 border-t px-4 pt-2.5 pb-4">
                      {/* Error Box */}
                      {nodeExec.error && (
                        <div className="border-destructive bg-destructive/5 text-destructive border-l-2 px-3 py-2 text-xs">
                          <p className="font-semibold">Execution error</p>
                          <p className="mt-0.5 font-mono text-[11px] break-words whitespace-pre-wrap">
                            {nodeExec.error}
                          </p>
                        </div>
                      )}

                      {/* Assistant Message */}
                      {nodeExec.assistantMessage && (
                        <div className="border-border bg-muted/30 border-l-2 px-3 py-2 text-xs">
                          <p className="text-foreground font-semibold">Assistant response</p>
                          <p className="text-foreground mt-1 break-words whitespace-pre-wrap">
                            {nodeExec.assistantMessage}
                          </p>
                        </div>
                      )}

                      {/* Inputs Section */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Input {inputKeys.length > 0 && `(${inputKeys.length})`}
                          </span>
                          {nodeExec.inputs && inputKeys.length > 0 && (
                            <CopyButton
                              text={JSON.stringify(nodeExec.inputs, null, 2)}
                              label="Copy JSON"
                            />
                          )}
                        </div>
                        {nodeExec.inputs && inputKeys.length > 0 ? (
                          <KeyValueViewer data={nodeExec.inputs} />
                        ) : (
                          <p className="text-muted-foreground py-0.5 text-xs italic">
                            No input data
                          </p>
                        )}
                      </div>

                      {/* Outputs Section */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Output {outputKeys.length > 0 && `(${outputKeys.length})`}
                          </span>
                          {nodeExec.outputs && outputKeys.length > 0 && (
                            <CopyButton
                              text={JSON.stringify(nodeExec.outputs, null, 2)}
                              label="Copy JSON"
                            />
                          )}
                        </div>
                        {nodeExec.outputs && outputKeys.length > 0 ? (
                          <KeyValueViewer data={nodeExec.outputs} />
                        ) : (
                          <p className="text-muted-foreground py-0.5 text-xs italic">
                            {nodeExec.status === 'running'
                              ? 'Waiting for output…'
                              : nodeExec.status === 'skipped'
                                ? 'Node was skipped'
                                : nodeExec.status === 'failed'
                                  ? 'No output (node failed)'
                                  : 'No output data produced'}
                          </p>
                        )}
                      </div>

                      {/* Optional note */}
                      {nodeExec.message && !nodeExec.error && !nodeExec.assistantMessage && (
                        <p className="text-muted-foreground text-[11px] italic">
                          Note: {nodeExec.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
