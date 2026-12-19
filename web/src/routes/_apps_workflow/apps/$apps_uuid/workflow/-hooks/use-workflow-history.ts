import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { Edge, EdgeChange, EdgeChangeset, Node, NodeChange, NodeChangeset } from '@xyflow/react'
import { useEdgesState, useNodesState } from '@xyflow/react'

const DEFAULT_MAX_HISTORY = 50
const POSITION_DRAG_RESET_MS = 300

export interface WorkflowHistorySnapshot<TNode extends Node, TEdge extends Edge> {
  nodes: Array<TNode>
  edges: Array<TEdge>
}

function cloneWorkflowSnapshot<TNode extends Node, TEdge extends Edge>(
  snapshotNodes: Array<TNode>,
  snapshotEdges: Array<TEdge>,
): WorkflowHistorySnapshot<TNode, TEdge> {
  return {
    nodes: structuredClone(snapshotNodes),
    edges: structuredClone(snapshotEdges),
  }
}

/** Snapshots before apply. Excludes node `add` — RF emits `add` after programmatic `setNodes`, which would duplicate the canvas `takeSnapshot` and break undo order. Canvas calls `takeSnapshot` for programmatic adds/connects. */
function shouldTakeSnapshotBeforeNodeChange(change: NodeChange): boolean {
  return change.type === 'remove' || change.type === 'replace' || change.type === 'dimensions'
}

/** Same as nodes: skip edge `add` so `onConnect` + explicit `takeSnapshot` is not followed by an extra snapshot. */
function shouldTakeSnapshotBeforeEdgeChange(change: EdgeChange): boolean {
  return change.type === 'remove' || change.type === 'replace'
}

function hasPositionChange(changes: Array<NodeChange>): boolean {
  return changes.some((c) => c.type === 'position')
}

export interface UseWorkflowHistoryOptions<TNode extends Node, TEdge extends Edge> {
  initialNodes: Array<TNode>
  initialEdges: Array<TEdge>
  maxHistory?: number
  /** When false, Undo/Redo keyboard shortcuts do nothing (e.g. pass `!drawerOpen`). */
  keyboardShortcutsEnabled?: boolean
  /** Runs after undo/redo applies (microtask); use to reset transient UI/session flags tied to edits. */
  onHistoryNavigate?: () => void
}

export interface UseWorkflowHistoryReturn<TNode extends Node, TEdge extends Edge> {
  nodes: Array<TNode>
  edges: Array<TEdge>
  setNodes: ReturnType<typeof useNodesState<TNode>>[1]
  setEdges: ReturnType<typeof useEdgesState<TEdge>>[1]
  onNodesChange: (changes: NodeChangeset<TNode>) => void
  onEdgesChange: (changes: EdgeChangeset<TEdge>) => void
  takeSnapshot: () => void
  /** Capture one history entry, then apply nodes and edges together (e.g. add node + split edge). */
  applyGraphChange: (
    updater: (
      nodes: Array<TNode>,
      edges: Array<TEdge>,
    ) => { nodes: Array<TNode>; edges: Array<TEdge> },
  ) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
}

export function useWorkflowHistory<TNode extends Node = Node, TEdge extends Edge = Edge>({
  initialNodes,
  initialEdges,
  maxHistory = DEFAULT_MAX_HISTORY,
  keyboardShortcutsEnabled = true,
  onHistoryNavigate,
}: UseWorkflowHistoryOptions<TNode, TEdge>): UseWorkflowHistoryReturn<TNode, TEdge> {
  const [nodes, setNodes, onNodesChange] = useNodesState<TNode>(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<TEdge>(initialEdges)

  const [past, setPast] = useState<Array<WorkflowHistorySnapshot<TNode, TEdge>>>([])
  const [future, setFuture] = useState<Array<WorkflowHistorySnapshot<TNode, TEdge>>>([])

  const restoringRef = useRef(false)

  const nodesRef = useRef<Array<TNode>>(initialNodes)
  const edgesRef = useRef<Array<TEdge>>(initialEdges)

  useLayoutEffect(() => {
    nodesRef.current = nodes
    edgesRef.current = edges
  }, [edges, nodes])

  const positionDragCapturedRef = useRef(false)
  const positionResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const takeSnapshotInternal = useCallback(() => {
    if (restoringRef.current) return
    const snap = cloneWorkflowSnapshot<TNode, TEdge>(nodesRef.current, edgesRef.current)
    setPast((p) => [...p, snap].slice(-maxHistory))
    setFuture([])
  }, [maxHistory])

  const takeSnapshot = useCallback(() => {
    takeSnapshotInternal()
  }, [takeSnapshotInternal])

  const applyGraphChange = useCallback(
    (
      updater: (
        currentNodes: Array<TNode>,
        currentEdges: Array<TEdge>,
      ) => { nodes: Array<TNode>; edges: Array<TEdge> },
    ) => {
      takeSnapshotInternal()
      const next = updater(nodesRef.current, edgesRef.current)
      setNodes(next.nodes)
      setEdges(next.edges)
    },
    [setEdges, setNodes, takeSnapshotInternal],
  )

  const schedulePositionDragReset = useCallback(() => {
    if (positionResetTimerRef.current) {
      clearTimeout(positionResetTimerRef.current)
    }
    positionResetTimerRef.current = setTimeout(() => {
      positionDragCapturedRef.current = false
      positionResetTimerRef.current = null
    }, POSITION_DRAG_RESET_MS)
  }, [])

  const wrappedOnNodesChange = useCallback(
    (changes: NodeChangeset<TNode>) => {
      if (!restoringRef.current) {
        const changeList = changes.toArray()
        const structural = changeList.some(shouldTakeSnapshotBeforeNodeChange)
        const position = hasPositionChange(changeList)
        const shouldSnapshotForPosition = position && !positionDragCapturedRef.current

        if (structural || shouldSnapshotForPosition) {
          takeSnapshotInternal()
        }

        if (position) {
          positionDragCapturedRef.current = true
          schedulePositionDragReset()
        }
      }

      onNodesChange(changes)
    },
    [onNodesChange, schedulePositionDragReset, takeSnapshotInternal],
  )

  const wrappedOnEdgesChange = useCallback(
    (changes: EdgeChangeset<TEdge>) => {
      if (!restoringRef.current && changes.toArray().some(shouldTakeSnapshotBeforeEdgeChange)) {
        takeSnapshotInternal()
      }
      onEdgesChange(changes)
    },
    [onEdgesChange, takeSnapshotInternal],
  )

  const undo = useCallback(() => {
    setPast((pastStack) => {
      if (pastStack.length === 0) return pastStack

      const previous = pastStack[pastStack.length - 1]
      const current = cloneWorkflowSnapshot<TNode, TEdge>(nodesRef.current, edgesRef.current)

      restoringRef.current = true
      setFuture((f) => [current, ...f].slice(0, maxHistory))
      setNodes(previous.nodes)
      setEdges(previous.edges)
      queueMicrotask(() => {
        restoringRef.current = false
        onHistoryNavigate?.()
      })

      return pastStack.slice(0, -1)
    })
  }, [maxHistory, onHistoryNavigate, setEdges, setNodes])

  const redo = useCallback(() => {
    setFuture((futureStack) => {
      if (futureStack.length === 0) return futureStack

      const next = futureStack[0]
      const current = cloneWorkflowSnapshot<TNode, TEdge>(nodesRef.current, edgesRef.current)

      restoringRef.current = true
      setPast((p) => [...p, current].slice(-maxHistory))
      setNodes(next.nodes)
      setEdges(next.edges)
      queueMicrotask(() => {
        restoringRef.current = false
        onHistoryNavigate?.()
      })

      return futureStack.slice(1)
    })
  }, [maxHistory, onHistoryNavigate, setEdges, setNodes])

  useEffect(() => {
    if (!keyboardShortcutsEnabled) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return

      const target = e.target as HTMLElement | null
      if (!target) return
      if (target.closest('[role="dialog"]')) return
      if (target.closest('[data-workflow-ignore-shortcuts]')) return

      const tag = target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (target.isContentEditable) return

      const key = e.key.toLowerCase()

      // Undo: Ctrl+Z (Linux/Windows) or Cmd+Z (macOS)
      if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
        return
      }

      // Redo: Ctrl+Y, Ctrl+Shift+Z / Cmd+Shift+Z (avoid Meta+Y for redo on macOS)
      if (
        (e.ctrlKey && key === 'y') ||
        (((e.ctrlKey && !e.metaKey) || (e.metaKey && !e.ctrlKey)) && key === 'z' && e.shiftKey)
      ) {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [keyboardShortcutsEnabled, redo, undo])

  useEffect(() => {
    return () => {
      if (positionResetTimerRef.current) {
        clearTimeout(positionResetTimerRef.current)
      }
    }
  }, [])

  return {
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange: wrappedOnNodesChange,
    onEdgesChange: wrappedOnEdgesChange,
    takeSnapshot,
    applyGraphChange,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  }
}
