import { env } from '#/env'
import { getBrowserAuthToken } from '#/lib/auth-cookie'
import type { ChatMessage } from '#/lib/workflow/types/nodes/trigger'

export interface WorkflowExecutionEvent {
  step: number
  event_type: string
  worker_id?: string | null
  message?: string | null
  inputs?: Record<string, unknown>
  outputs?: Record<string, unknown>
}

export interface WorkflowExecuteParams {
  appId: string
  triggerType: string
  nodes?: unknown
  edges?: unknown
  chatMessage?: string
  triggerNodeId: string
  inputs: Record<string, unknown>
  chatHistory?: Array<ChatMessage>
  sessionId?: string
  webhookPayload?: unknown
  signal?: AbortSignal
  onEvent: (event: WorkflowExecutionEvent) => void
  onError: (error: unknown) => void
  onComplete: () => void
}

function resolveUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  const base = env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export async function executeWorkflowStream({
  appId,
  triggerType,
  nodes,
  edges,
  chatMessage,
  triggerNodeId,
  inputs,
  chatHistory,
  sessionId,
  webhookPayload,
  signal,
  onEvent,
  onError,
  onComplete,
}: WorkflowExecuteParams): Promise<void> {
  try {
    const url = resolveUrl(`/api/apps/${appId}/workflows/execute`)
    const token = getBrowserAuthToken()

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(url, {
      method: 'POST',
      signal,
      headers,
      body: JSON.stringify({
        trigger_type: triggerType,
        nodes,
        edges,
        chat_message: chatMessage,
        trigger_node_id: triggerNodeId,
        inputs,
        chat_history: chatHistory,
        session_id: sessionId,
        webhook_payload: webhookPayload,
      }),
    })

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        message?: string
        error?: string
      } | null
      throw new Error(
        body?.message ??
          body?.error ??
          `Execution failed (${response.status}): ${response.statusText}`,
      )
    }

    if (!response.body) {
      throw new Error('ReadableStream not supported in this browser.')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let dataLines: Array<string> = []
    function dispatch() {
      if (!dataLines.length) return
      const event: unknown = JSON.parse(dataLines.join('\n'))
      dataLines = []
      if (
        !event ||
        typeof event !== 'object' ||
        !('event_type' in event) ||
        typeof event.event_type !== 'string'
      ) {
        throw new Error('Received an invalid workflow event.')
      }
      onEvent(event as WorkflowExecutionEvent)
    }
    function line(value: string) {
      if (!value) dispatch()
      else if (value.startsWith('data:')) dataLines.push(value.slice(5).trimStart())
    }
    try {
      for (;;) {
        const { done, value } = await reader.read()
        buffer += done ? decoder.decode() : decoder.decode(value, { stream: true })
        let end: number
        while ((end = buffer.indexOf('\n')) >= 0) {
          line(buffer.slice(0, end).replace(/\r$/, ''))
          buffer = buffer.slice(end + 1)
        }
        if (done) {
          if (buffer) line(buffer.replace(/\r$/, ''))
          dispatch()
          break
        }
      }
    } finally {
      reader.releaseLock()
    }
    onComplete()
  } catch (error) {
    if (!signal?.aborted) onError(error)
  }
}
