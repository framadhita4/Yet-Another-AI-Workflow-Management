import { useEffect, useRef, useState } from 'react'

import { useForm } from '@tanstack/react-form'
import { useStore } from '@tanstack/react-store'

import type { Edge } from '@xyflow/react'
import { LoaderCircle, Send, Settings2 } from 'lucide-react'

import { Button } from '#/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/layout/dialog'
import { Typography } from '#/components/ui/typography'
import {
  getChatHistory,
  getReachableNodes,
  getTriggerInputs,
  parseTriggerInputs,
} from '#/lib/workflow/trigger-inputs'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import type { ChatMessage, TriggerNodeData } from '#/lib/workflow/types/nodes/trigger'
import type { WorkflowExecutionEvent } from '#/services/workflows/executeWorkflow'
import { executeWorkflowStream } from '#/services/workflows/executeWorkflow'

import { triggerFieldClass } from './forms/trigger/trigger-input-editor'
import { WorkflowExecutionActivity } from './workflow-execution-activity'

export function WorkflowTriggerTest({
  appId,
  nodeId,
  trigger,
  nodes,
  edges,
  triggers,
  open,
  onOpenChange,
  onSelect,
  onConfigure,
  busy,
  setBusy,
}: {
  appId: string
  nodeId: string
  trigger: TriggerNodeData
  nodes: Array<WorkflowRfNode>
  edges: Array<Edge>
  triggers: Array<WorkflowRfNode>
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (id: string) => void
  onConfigure: () => void
  busy: boolean
  setBusy: (busy: boolean) => void
}) {
  const [messages, setMessages] = useState<Array<ChatMessage>>([])
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID())
  const [events, setEvents] = useState<Array<WorkflowExecutionEvent>>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const request = useRef<AbortController | null>(null)
  const form = useForm({
    defaultValues: { message: '', payload: '{}', inputs: {} as Record<string, string> },
  })
  const draft = useStore(form.store, (state) => state.values)
  const branch = getReachableNodes(nodeId, nodes, edges)
  const inputs = getTriggerInputs(trigger, branch)
  const isChat = trigger.type === 'chat_trigger'
  const memory = isChat ? trigger.parameters.memory : undefined
  const history = getChatHistory(messages, memory?.enabled ?? false, memory?.maxMessages ?? 20)
  const invalidStart = edges.some((edge) => edge.target === nodeId)
  const noNextNode = branch.length < 2

  const currentTriggerInputs = (() => {
    if (trigger.type === 'manual_trigger') {
      const parsed = parseTriggerInputs(inputs, draft.inputs)
      return parsed.values
    }
    if (trigger.type === 'chat_trigger') {
      return { message: draft.message.trim() }
    } else {
      try {
        return JSON.parse(draft.payload) as Record<string, unknown>
      } catch {
        return { payload: draft.payload }
      }
    }
    return undefined
  })()

  useEffect(
    () => () => {
      request.current?.abort()
    },
    [],
  )

  async function run() {
    if (busy || request.current || invalidStart || noNextNode) return
    const parsed = parseTriggerInputs(inputs, draft.inputs)
    const nextErrors: Record<string, string> = Object.fromEntries(
      Object.entries(parsed.errors).map(([key, value]) => [`inputs.${key}`, value]),
    )
    if (isChat && !draft.message.trim())
      nextErrors.message = 'Write a message to start this conversation.'
    let webhookPayload: unknown
    if (trigger.type === 'webhook_trigger') {
      try {
        webhookPayload = JSON.parse(draft.payload)
        if (!webhookPayload || typeof webhookPayload !== 'object' || Array.isArray(webhookPayload))
          throw new Error('Expected an object')
      } catch {
        nextErrors.payload = 'Enter a valid JSON object for the webhook payload.'
      }
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setEvents([])
    setStatus('Running workflow…')
    const message = draft.message.trim()
    const outcome = { finished: false, failed: false }
    const replies: Array<ChatMessage> = []
    await executeWorkflowStream({
      appId,
      nodes,
      edges,
      triggerType: trigger.type.replace('_trigger', ''),
      triggerNodeId: nodeId,
      inputs: parsed.values,
      chatMessage: isChat ? message : undefined,
      chatHistory: isChat ? history : undefined,
      sessionId: isChat ? sessionId : undefined,
      webhookPayload,
      signal: controller.signal,
      onEvent: (event) => {
        setEvents((previous) => [...previous, event])
        if (event.event_type === 'AssistantMessage' && event.message)
          replies.push({ role: 'assistant', content: event.message })
        if (['Error', 'WorkerFailed', 'Failed'].includes(event.event_type)) {
          outcome.failed = true
          setErrors({ execution: event.message ?? 'The workflow failed.' })
        }
        if (event.event_type === 'Finished') outcome.finished = true
      },
      onError: (error) => {
        outcome.failed = true
        setErrors({
          execution: error instanceof Error ? error.message : 'Unable to start the workflow.',
        })
      },
      onComplete: () => {
        if (!outcome.finished && !outcome.failed) {
          outcome.failed = true
          setErrors({ execution: 'The connection closed before the workflow finished. Try again.' })
        }
      },
    })
    request.current = null
    setBusy(false)
    if (controller.signal.aborted) return
    if (outcome.finished && !outcome.failed) {
      setStatus('Execution complete')
      if (isChat) {
        setMessages((previous) =>
          [...previous, { role: 'user', content: message } as ChatMessage, ...replies].slice(-100),
        )
        form.setFieldValue('message', '')
      }
    } else setStatus('Execution failed')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-background flex h-[82vh] max-h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-none border p-0 shadow-none">
        <DialogHeader className="border-border mb-0 shrink-0 border-b px-5 py-3">
          <div className="flex items-center justify-between gap-4 pr-6">
            <div>
              <DialogTitle className="text-sm font-semibold tracking-tight">
                {isChat
                  ? 'Test conversation'
                  : trigger.type === 'webhook_trigger'
                    ? 'Test webhook'
                    : 'Test workflow'}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Configure inputs and test workflow execution.
              </DialogDescription>
            </div>
            {busy && (
              <div className="text-muted-foreground flex items-center gap-1.5 font-mono text-xs">
                <LoaderCircle className="text-primary size-3 animate-spin" />
                <span>Running…</span>
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="divide-border flex min-h-0 flex-1 flex-col divide-y overflow-hidden md:flex-row md:divide-x md:divide-y-0">
          {/* Left Panel: Trigger configuration & inputs */}
          <div className="bg-background flex min-h-0 w-full shrink-0 flex-col space-y-4 overflow-y-auto p-5 md:w-[42%] lg:w-[40%]">
            <div className="flex items-end gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                Starting point
                <select
                  className={triggerFieldClass}
                  value={nodeId}
                  onChange={(e) => onSelect(e.target.value)}
                  disabled={busy}
                >
                  {triggers.map((node, index) => (
                    <option key={node.id} value={node.id}>
                      {index + 1}. {node.data.label} · {node.data.type.replace('_trigger', '')}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                size="icon"
                disabled={busy}
                onClick={onConfigure}
                aria-label="Configure starting node"
              >
                <Settings2 className="size-4" />
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {branch.length} connected node{branch.length === 1 ? '' : 's'} · Only this starting
              point is selected.
            </p>
            {invalidStart && (
              <Typography className="text-destructive" role="alert">
                A trigger must be a starting node. Remove its incoming connections.
              </Typography>
            )}
            {noNextNode && (
              <Typography className="text-destructive" role="alert">
                Connect this trigger to a downstream node before testing.
              </Typography>
            )}
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void run()
              }}
            >
              <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4 disabled:opacity-60">
                {inputs.length > 0 && (
                  <section className="border-border flex flex-col gap-3 border-t pt-4">
                    <h3 className="text-sm font-semibold">
                      Workflow inputs{' '}
                      <span className="text-muted-foreground">({inputs.length})</span>
                    </h3>
                    {inputs.map((input, index) => (
                      <label key={`${input.name}-${index}`} className="flex flex-col gap-1 text-sm">
                        <span className="font-mono">
                          inputs.{input.name}{' '}
                          <span className="text-muted-foreground font-sans text-xs">
                            {input.type} · {input.required ? 'Required' : 'Optional'}
                          </span>
                        </span>
                        {input.type === 'boolean' ? (
                          <select
                            className={triggerFieldClass}
                            value={
                              Object.hasOwn(draft.inputs, input.name)
                                ? draft.inputs[input.name]
                                : (input.defaultValue ?? '')
                            }
                            onChange={(e) =>
                              form.setFieldValue('inputs', {
                                ...draft.inputs,
                                [input.name]: e.target.value,
                              })
                            }
                            aria-invalid={Boolean(errors[`inputs.${input.name}`])}
                          >
                            <option value="">Choose a value</option>
                            <option value="true">True</option>
                            <option value="false">False</option>
                          </select>
                        ) : (
                          <textarea
                            rows={input.type === 'json' ? 3 : 1}
                            className={triggerFieldClass}
                            value={
                              Object.hasOwn(draft.inputs, input.name)
                                ? draft.inputs[input.name]
                                : (input.defaultValue ?? '')
                            }
                            onChange={(e) =>
                              form.setFieldValue('inputs', {
                                ...draft.inputs,
                                [input.name]: e.target.value,
                              })
                            }
                            aria-invalid={Boolean(errors[`inputs.${input.name}`])}
                          />
                        )}
                        {errors[`inputs.${input.name}`] && (
                          <span role="alert" className="text-destructive text-xs">
                            {errors[`inputs.${input.name}`]}
                          </span>
                        )}
                      </label>
                    ))}
                  </section>
                )}
                {trigger.type === 'webhook_trigger' && (
                  <label className="flex flex-col gap-2 text-sm">
                    Sample webhook payload
                    <span className="text-muted-foreground font-mono text-xs break-all">
                      {trigger.parameters.method} {trigger.parameters.webhookUrl}
                    </span>
                    <textarea
                      className={`${triggerFieldClass} font-mono`}
                      rows={5}
                      value={draft.payload}
                      onChange={(e) => form.setFieldValue('payload', e.target.value)}
                      aria-invalid={Boolean(errors.payload)}
                    />
                    {errors.payload && (
                      <span role="alert" className="text-destructive text-xs">
                        {errors.payload}
                      </span>
                    )}
                    <span className="text-muted-foreground text-xs">
                      JSON object available as payload. This simulates an incoming request; it does
                      not call the URL.
                    </span>
                  </label>
                )}
                {isChat && (
                  <section className="flex flex-col gap-3">
                    <div className="border-border flex items-center justify-between gap-2 border-t pt-4">
                      <p className="text-muted-foreground text-xs">
                        {memory?.enabled
                          ? `Memory on · ${history.length} previous messages included`
                          : 'Memory off · Each message starts without history'}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setMessages([])
                          setSessionId(crypto.randomUUID())
                          setEvents([])
                          setStatus('')
                          setErrors({})
                        }}
                      >
                        New conversation
                      </Button>
                    </div>
                    {messages.length > 0 ? (
                      <div
                        role="log"
                        aria-label="Conversation"
                        className="border-border flex max-h-60 flex-col gap-3 overflow-y-auto border p-3"
                      >
                        {messages.map((entry, index) => (
                          <div key={index} className="text-sm">
                            <p className="text-muted-foreground text-xs font-semibold">
                              {entry.role === 'user' ? 'You' : 'Assistant'}
                            </p>
                            <p className="mt-1 break-words whitespace-pre-wrap">{entry.content}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground py-4 text-center text-sm">
                        Send the first message to test this workflow.
                      </p>
                    )}
                    <label className="flex flex-col gap-2 text-sm">
                      Message
                      <textarea
                        className={triggerFieldClass}
                        rows={3}
                        placeholder="Type a message…"
                        aria-label="Message"
                        aria-required="true"
                        aria-describedby={`chat-hint-${nodeId}`}
                        value={draft.message}
                        onChange={(e) => form.setFieldValue('message', e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault()
                            void run()
                          }
                        }}
                        aria-invalid={Boolean(errors.message)}
                      />
                      {errors.message && (
                        <span role="alert" className="text-destructive text-xs">
                          {errors.message}
                        </span>
                      )}
                      <span id={`chat-hint-${nodeId}`} className="text-muted-foreground text-xs">
                        Ctrl / ⌘ + Enter to send. Conversation history stays in this editor session.
                      </span>
                    </label>
                  </section>
                )}
              </fieldset>
              {errors.execution && (
                <p role="alert" className="text-destructive text-sm">
                  {errors.execution}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <p role="status" className="text-muted-foreground text-xs">
                  {status ||
                    (inputs.length
                      ? 'Required inputs are checked before starting.'
                      : 'No additional inputs needed.')}
                </p>
                <Button
                  type="submit"
                  disabled={busy || invalidStart || noNextNode || (isChat && !draft.message.trim())}
                >
                  {busy ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : isChat ? (
                    <Send className="size-4" />
                  ) : null}
                  {busy ? 'Running…' : isChat ? 'Send message' : 'Run workflow'}
                </Button>
              </div>
            </form>
          </div>

          {/* Right Panel: Execution activity with live input/output detail */}
          <div className="bg-background flex min-h-0 flex-1 flex-col overflow-hidden">
            <WorkflowExecutionActivity
              events={events}
              busy={busy}
              status={status}
              nodes={nodes}
              triggerNodeId={nodeId}
              triggerInputs={currentTriggerInputs}
              onClear={() => {
                setEvents([])
                setStatus('')
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
