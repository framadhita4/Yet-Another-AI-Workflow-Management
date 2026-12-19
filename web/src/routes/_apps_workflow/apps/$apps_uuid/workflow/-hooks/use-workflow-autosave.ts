import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { Edge } from '@xyflow/react'

import type { WorkflowRfNode } from '#/lib/workflow/types/graph'

const DEFAULT_DEBOUNCE_MS = 1000

export type WorkflowAutosaveStatus = 'saved' | 'saving' | 'dirty' | 'error'

function serializeGraph(nodes: Array<WorkflowRfNode>, edges: Array<Edge>): string {
  return JSON.stringify({ nodes, edges })
}

export interface UseWorkflowAutosaveOptions {
  nodes: Array<WorkflowRfNode>
  edges: Array<Edge>
  onSave?: (nodes: Array<WorkflowRfNode>, edges: Array<Edge>) => Promise<void>
  enabled?: boolean
  debounceMs?: number
}

export interface UseWorkflowAutosaveReturn {
  status: WorkflowAutosaveStatus
}

export function useWorkflowAutosave({
  nodes,
  edges,
  onSave,
  enabled = true,
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: UseWorkflowAutosaveOptions): UseWorkflowAutosaveReturn {
  const [status, setStatus] = useState<WorkflowAutosaveStatus>('saved')

  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const onSaveRef = useRef(onSave)
  const enabledRef = useRef(enabled)
  const lastSavedSerializedRef = useRef<string | null>(null)
  const isFirstRenderRef = useRef(true)
  const saveInFlightRef = useRef(false)
  const pendingAfterFlightRef = useRef(false)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useLayoutEffect(() => {
    nodesRef.current = nodes
    edgesRef.current = edges
    onSaveRef.current = onSave
    enabledRef.current = enabled
  }, [nodes, edges, onSave, enabled])

  const performSave = useCallback(async function saveWorkflowGraph() {
    const save = onSaveRef.current
    if (!save || !enabledRef.current) return

    const snapshotAtStart = serializeGraph(nodesRef.current, edgesRef.current)
    if (snapshotAtStart === lastSavedSerializedRef.current) {
      setStatus('saved')
      return
    }

    if (saveInFlightRef.current) {
      pendingAfterFlightRef.current = true
      return
    }

    saveInFlightRef.current = true
    setStatus('saving')

    const nodesToSave = nodesRef.current
    const edgesToSave = edgesRef.current

    try {
      await save(nodesToSave, edgesToSave)
      const latestSerialized = serializeGraph(nodesRef.current, edgesRef.current)
      lastSavedSerializedRef.current = latestSerialized
      setStatus(latestSerialized === snapshotAtStart ? 'saved' : 'dirty')
    } catch {
      setStatus('error')
    } finally {
      saveInFlightRef.current = false

      if (pendingAfterFlightRef.current) {
        pendingAfterFlightRef.current = false
        const latest = serializeGraph(nodesRef.current, edgesRef.current)
        if (latest !== lastSavedSerializedRef.current) {
          await saveWorkflowGraph()
        }
      }
    }
  }, [])

  useEffect(() => {
    if (!onSave || !enabled) return

    const currentSerialized = serializeGraph(nodes, edges)

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      lastSavedSerializedRef.current = currentSerialized
      return
    }

    if (currentSerialized === lastSavedSerializedRef.current) {
      if (!saveInFlightRef.current) {
        setStatus((prev) => (prev === 'error' ? prev : 'saved'))
      }
      return
    }

    setStatus((prev) => (prev === 'saving' ? 'saving' : 'dirty'))

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      void performSave()
    }, debounceMs)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
    }
  }, [nodes, edges, onSave, enabled, debounceMs, performSave])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  return { status }
}
