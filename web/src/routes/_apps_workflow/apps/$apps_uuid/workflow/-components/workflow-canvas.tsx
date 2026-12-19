import '@xyflow/react/dist/style.css'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { Connection, Edge } from '@xyflow/react'
import {
  addEdge,
  Background,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'

import type { VariableOption } from '#/components/ui/form/variable-input'
import { isLlmAuxiliaryConnectionAllowed } from '#/lib/workflow/connection-rules'
import { initialEdges, initialNodes } from '#/lib/workflow/constants'
import type { NodeTemplate } from '#/lib/workflow/node-templates'
import { createNodeFromTemplate } from '#/lib/workflow/node-templates'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'
import { getUpstreamVariableOptions } from '#/lib/workflow/upstream-variables'

import { useWorkflowAutosave } from '../-hooks/use-workflow-autosave'
import { useWorkflowHistory } from '../-hooks/use-workflow-history'
import { edgeTypes } from './edges'
import { InsertNodePopover } from './edges/insert-node-popover'
import NodeConfigDrawer from './node-config-drawer'
import { nodeTypes } from './nodes'
import { WorkflowAutosaveStatusPanel } from './workflow-autosave-status'
import { WorkflowCanvasControls } from './workflow-canvas-controls'
import { WorkflowHistoryControls } from './workflow-history-controls'
import { WorkflowTriggerFab } from './workflow-trigger-fab'

export type WorkflowCanvasProps = {
  appId: string
  workflowId?: string
  workflowName?: string
  workflowIcon?: string
  onEditMetadata?: () => void
  initialNodes?: Array<WorkflowRfNode>
  initialEdges?: Array<Edge>
  onSave?: (nodes: Array<WorkflowRfNode>, edges: Array<Edge>) => Promise<void>
}

function WorkflowCanvasInner({
  appId,
  workflowId: _workflowId,
  workflowName,
  workflowIcon,
  onEditMetadata,
  initialNodes: initialNodesProp,
  initialEdges: initialEdgesProp,
  onSave,
}: WorkflowCanvasProps) {
  const canvasInitialNodes = (initialNodesProp ?? initialNodes) as Array<WorkflowRfNode>
  const canvasInitialEdges = initialEdgesProp ?? initialEdges

  const [drawerOpen, setDrawerOpen] = useState(false)
  const configEditCapturedRef = useRef(false)

  const resetConfigEditCaptured = useCallback(() => {
    configEditCapturedRef.current = false
  }, [])

  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    takeSnapshot,
    applyGraphChange,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useWorkflowHistory<WorkflowRfNode, Edge>({
    initialNodes: canvasInitialNodes,
    initialEdges: canvasInitialEdges,
    keyboardShortcutsEnabled: !drawerOpen,
    onHistoryNavigate: resetConfigEditCaptured,
  })

  const { status: autosaveStatus } = useWorkflowAutosave({
    nodes,
    edges,
    onSave,
    enabled: Boolean(onSave),
  })

  useEffect(() => {
    if (!drawerOpen) {
      resetConfigEditCaptured()
    }
  }, [drawerOpen, resetConfigEditCaptured])

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    x: number
    y: number
  } | null>(null)
  const [showPaneContextMenu, setShowPaneContextMenu] = useState(false)
  const [targetParentLoopId, setTargetParentLoopId] = useState<string | null>(null)

  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const { screenToFlowPosition } = useReactFlow()

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null
    return nodes.find((n) => n.id === selectedNodeId) ?? null
  }, [nodes, selectedNodeId])

  const passedVariables = useMemo<Array<VariableOption>>(() => {
    if (!selectedNodeId) return []
    return getUpstreamVariableOptions(selectedNodeId, nodes, edges)
  }, [selectedNodeId, nodes, edges])

  const updateNodeData = useCallback(
    (
      nodeId: string,
      updater: WorkflowNodeData | ((prev: WorkflowNodeData) => WorkflowNodeData),
    ) => {
      if (!configEditCapturedRef.current) {
        takeSnapshot()
        configEditCapturedRef.current = true
      }
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== nodeId) return n
          const nextData = typeof updater === 'function' ? updater(n.data) : updater
          return { ...n, data: nextData }
        }),
      )
    },
    [setNodes, takeSnapshot],
  )

  const isLoopBoundaryConnectionAllowed = useCallback(
    (connection: Connection | Edge): boolean => {
      if (!connection.source || !connection.target) return true

      const sourceNode = nodes.find((n) => n.id === connection.source) ?? null
      const targetNode = nodes.find((n) => n.id === connection.target) ?? null
      if (!sourceNode || !targetNode) return true

      const sourceParent = (sourceNode as any).parentId as string | undefined
      const targetParent = (targetNode as any).parentId as string | undefined

      // both inside a container: must be same parent
      if (sourceParent && targetParent) {
        return sourceParent === targetParent
      }

      // one inside, one outside:
      // only allow if the outside endpoint is the loop container itself
      if (sourceParent && !targetParent) {
        return targetNode.id === sourceParent
      }

      if (!sourceParent && targetParent) {
        return sourceNode.id === targetParent
      }

      return true
    },
    [nodes],
  )

  const isValidConnection = useCallback(
    (connection: Connection | Edge) => {
      if (!isLoopBoundaryConnectionAllowed(connection)) return false
      return isLlmAuxiliaryConnectionAllowed(connection, nodes)
    },
    [nodes, isLoopBoundaryConnectionAllowed],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!isValidConnection(connection)) return
      takeSnapshot()
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'workflow',
            data:
              connection.sourceHandle && connection.targetHandle
                ? {
                    sourcePortId: connection.sourceHandle,
                    targetPortId: connection.targetHandle,
                  }
                : undefined,
          },
          eds,
        ),
      )
    },
    [setEdges, takeSnapshot, isValidConnection],
  )

  const onNodeClick = useCallback(
    (_: unknown, node: WorkflowRfNode) => {
      setSelectedNodeId(node.id)
      setDrawerOpen(true)
    },
    [setSelectedNodeId, setDrawerOpen],
  )

  const addNode = useCallback(
    (template: NodeTemplate) => {
      if (!contextMenuPosition) return

      const position = screenToFlowPosition({
        x: contextMenuPosition.x,
        y: contextMenuPosition.y,
      })

      const newNode = createNodeFromTemplate(template, position)

      if (targetParentLoopId) {
        const parent = nodes.find((n) => n.id === targetParentLoopId)
        if (parent) {
          ;(newNode as any).parentId = targetParentLoopId
          ;(newNode as any).extent = 'parent'
          newNode.position = {
            x: position.x - parent.position.x,
            y: position.y - parent.position.y,
          }
        }
      }

      applyGraphChange((nds, eds) => ({
        nodes: [...nds, newNode as WorkflowRfNode],
        edges: eds,
      }))
      setContextMenuPosition(null)
      setShowPaneContextMenu(false)
      setTargetParentLoopId(null)
    },
    [contextMenuPosition, screenToFlowPosition, applyGraphChange, targetParentLoopId, nodes],
  )

  const handleAddNodeToEdge = useCallback(
    (edgeId: string, template: NodeTemplate, position: { x: number; y: number }) => {
      const edge = edges.find((e) => e.id === edgeId)
      if (!edge) return

      const newNode = createNodeFromTemplate(template, position)
      const newNodeData = newNode.data

      const firstInput = newNodeData.inputs[0]
      const firstOutput = newNodeData.outputs[0]

      applyGraphChange((nds, eds) => {
        const updatedEdges = eds.filter((e) => e.id !== edgeId)

        const edge1 = {
          id: `edge_${Date.now()}_1`,
          source: edge.source,
          target: newNode.id,
          sourceHandle: edge.sourceHandle,
          targetHandle: firstInput.id,
          type: 'workflow',
          data: {
            sourcePortId: edge.sourceHandle ?? '',
            targetPortId: firstInput.id,
          },
        }

        const edge2 = {
          id: `edge_${Date.now()}_2`,
          source: newNode.id,
          target: edge.target,
          sourceHandle: firstOutput.id,
          targetHandle: edge.targetHandle,
          type: 'workflow',
          data: {
            sourcePortId: firstOutput.id,
            targetPortId: edge.targetHandle ?? '',
          },
        }

        return {
          nodes: [...nds, newNode as WorkflowRfNode],
          edges: [...updatedEdges, edge1, edge2],
        }
      })
    },
    [edges, applyGraphChange],
  )

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      takeSnapshot()
      setEdges((eds) => eds.filter((e) => e.id !== edgeId))
    },
    [setEdges, takeSnapshot],
  )

  const edgeTypesWithHandlers = useMemo(
    () => ({
      workflow: (props: any) => {
        const WorkflowEdgeComponent = edgeTypes.workflow
        return (
          <WorkflowEdgeComponent
            {...props}
            onAddNodeToEdge={handleAddNodeToEdge}
            onDeleteEdge={handleDeleteEdge}
          />
        )
      },
    }),
    [handleAddNodeToEdge, handleDeleteEdge],
  )

  return (
    <>
      <div
        ref={reactFlowWrapper}
        className="tp-workflow-canvas h-full w-full flex-1"
        onContextMenu={(e) => {
          const target = e.target as HTMLElement
          if (
            target.closest('.react-flow__pane') &&
            !target.closest('.react-flow__node') &&
            !target.closest('.react-flow__edge')
          ) {
            e.preventDefault()
            setContextMenuPosition({ x: e.clientX, y: e.clientY })
            setShowPaneContextMenu(true)
            setTargetParentLoopId(null)
          }
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          isValidConnection={isValidConnection}
          onNodeClick={onNodeClick}
          onNodeContextMenu={(event, node) => {
            if (node.data.type !== 'loop') return
            event.preventDefault()
            setContextMenuPosition({ x: event.clientX, y: event.clientY })
            setShowPaneContextMenu(true)
            setTargetParentLoopId(node.id)
          }}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypesWithHandlers}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          snapToGrid
          snapGrid={[4, 4]}
          defaultEdgeOptions={{
            type: 'workflow',
            style: {
              strokeWidth: 2,
            },
          }}
          edgesReconnectable
          connectionLineStyle={{
            strokeWidth: 2,
          }}
        >
          <WorkflowHistoryControls
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={undo}
            onRedo={redo}
          />
          {onSave ? (
            <WorkflowAutosaveStatusPanel
              workflowName={workflowName}
              icon={workflowIcon}
              onEditMetadata={onEditMetadata}
              status={autosaveStatus}
            />
          ) : null}

          <WorkflowTriggerFab
            appId={appId}
            nodes={nodes}
            edges={edges}
            onConfigure={(id) => {
              setSelectedNodeId(id)
              setDrawerOpen(true)
            }}
          />
          <Background gap={16} size={1} bgColor="var(--accent)" />
          <WorkflowCanvasControls />
          <MiniMap position="bottom-left" pannable zoomable />
        </ReactFlow>
      </div>

      {showPaneContextMenu && contextMenuPosition && (
        <InsertNodePopover
          open={showPaneContextMenu}
          onOpenChange={(open) => {
            setShowPaneContextMenu(open)
            if (!open) {
              setContextMenuPosition(null)
              setTargetParentLoopId(null)
            }
          }}
          title="Add Node"
          anchorPoint={contextMenuPosition}
          onSelect={addNode}
        />
      )}

      {drawerOpen && selectedNode && (
        <NodeConfigDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          nodeId={selectedNode.id}
          nodeType={selectedNode.type}
          nodeData={selectedNode.data}
          updateNodeData={updateNodeData}
          passedVariables={passedVariables}
        />
      )}
    </>
  )
}

export default function WorkflowCanvas(props: WorkflowCanvasProps) {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasInner {...props} />
    </ReactFlowProvider>
  )
}
