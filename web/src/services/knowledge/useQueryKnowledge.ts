import { useCallback, useRef, useState } from 'react'

import { env } from '#/env'
import { getBrowserAuthToken } from '#/lib/auth-cookie'
import type { QueryKnowledgeInput } from '#/lib/types/knowledge.type'

type UseQueryKnowledgeReturn = {
  answer: string
  isStreaming: boolean
  error: string | null
  query: (input: QueryKnowledgeInput) => Promise<void>
  abort: () => void
  reset: () => void
}

function resolveUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const base = env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export default function useQueryKnowledge(): UseQueryKnowledgeReturn {
  const [answer, setAnswer] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const abort = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }, [])

  const reset = useCallback(() => {
    abort()
    setAnswer('')
    setError(null)
  }, [abort])

  const query = useCallback(async (input: QueryKnowledgeInput) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setAnswer('')
    setError(null)
    setIsStreaming(true)

    try {
      const url = resolveUrl(`/api/knowledge/collections/${input.collectionUuid}/query`)
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      const token = getBrowserAuthToken()
      if (token) headers['Authorization'] = `Bearer ${token}`

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: input.query,
          topK: input.topK ?? 5,
          model: input.model,
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text || `Request failed with status ${response.status}`)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let buffer = ''

      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || trimmed === ':') continue

          if (trimmed.startsWith('event: error')) {
            continue
          }

          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6)
            if (data === '[DONE]') continue
            setAnswer((prev) => prev + data)
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsStreaming(false)
      abortRef.current = null
    }
  }, [])

  return { answer, isStreaming, error, query, abort, reset }
}
