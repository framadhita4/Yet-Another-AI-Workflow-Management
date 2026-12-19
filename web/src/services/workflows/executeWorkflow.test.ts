import { afterEach, describe, expect, it, vi } from 'vitest'

import { executeWorkflowStream } from './executeWorkflow'

vi.mock('#/env', () => ({ env: { VITE_API_BASE_URL: 'http://localhost' } }))
vi.mock('#/lib/auth-cookie', () => ({ getBrowserAuthToken: () => 'test-token' }))
afterEach(() => vi.unstubAllGlobals())

function options() {
  return {
    appId: 'app',
    triggerType: 'chat',
    triggerNodeId: 'chat-1',
    inputs: { count: 0 },
    chatMessage: 'Hello',
    chatHistory: [{ role: 'user' as const, content: 'Earlier' }],
    sessionId: 'session',
    onEvent: vi.fn(),
    onError: vi.fn(),
    onComplete: vi.fn(),
  }
}

describe('workflow execution stream', () => {
  it('sends trigger context and handles split SSE chunks and an unterminated final event', async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream({
      start(controller) {
        for (const text of [
          'data: {"step":0,"event_',
          'type":"PreviewStarted"}\r\n\r\ndata: {"step":1,\n',
          'data: "event_type":"Finished"}',
        ])
          controller.enqueue(encoder.encode(text))
        controller.close()
      },
    })
    const fetch = vi.fn().mockResolvedValue(new Response(body))
    vi.stubGlobal('fetch', fetch)
    const params = options()
    await executeWorkflowStream(params)
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      trigger_node_id: 'chat-1',
      inputs: { count: 0 },
      chat_message: 'Hello',
      chat_history: [{ role: 'user', content: 'Earlier' }],
      session_id: 'session',
    })
    expect(params.onEvent.mock.calls.map((call) => call[0].event_type)).toEqual([
      'PreviewStarted',
      'Finished',
    ])
    expect(params.onComplete).toHaveBeenCalledOnce()
    expect(params.onError).not.toHaveBeenCalled()
  })

  it('surfaces backend validation errors instead of treating the stream as complete', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Missing required input: name' }), {
          status: 400,
        }),
      ),
    )
    const params = options()
    await executeWorkflowStream(params)
    expect(params.onError.mock.calls[0][0].message).toBe('Missing required input: name')
    expect(params.onComplete).not.toHaveBeenCalled()
  })

  it('reports malformed stream events as failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('data: invalid-json\n\n')))
    const params = options()
    await executeWorkflowStream(params)
    expect(params.onError).toHaveBeenCalledOnce()
    expect(params.onComplete).not.toHaveBeenCalled()
  })
})
