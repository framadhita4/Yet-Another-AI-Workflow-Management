import { useEffect, useRef, useState } from 'react'

import type { EdgeProps } from '@xyflow/react'
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, useReactFlow } from '@xyflow/react'
import { Plus } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { ContextMenu, ContextMenuTrigger } from '#/components/ui/context-menu'
import type { NodeTemplate, nodeTemplates } from '#/lib/workflow/node-templates'

import EdgeActionPopover from './edge-action-popover'
import { InsertNodePopover } from './insert-node-popover'

interface WorkflowEdgeProps extends EdgeProps {
  onAddNodeToEdge?: (
    edgeId: string,
    template: NodeTemplate,
    position: { x: number; y: number },
  ) => void
  onDeleteEdge?: (edgeId: string) => void
}

export default function WorkflowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  onAddNodeToEdge,
  onDeleteEdge,
}: WorkflowEdgeProps) {
  const [isEdgeHovered, setIsEdgeHovered] = useState(false)
  const [isLabelHovered, setIsLabelHovered] = useState(false)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const { screenToFlowPosition } = useReactFlow()
  const isHovered = isEdgeHovered || isLabelHovered || showAddMenu
  const edgeLeaveTimeoutRef = useRef<number | null>(null)

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY: sourceY,
    targetX,
    targetY: targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 6,
  })

  const handleAddNode = (template: (typeof nodeTemplates)[number]) => {
    if (onAddNodeToEdge) {
      const position = screenToFlowPosition({
        x: labelX,
        y: labelY,
      })
      onAddNodeToEdge(id, template, position)
    }
    setShowAddMenu(false)
  }

  const handleDeleteEdge = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (onDeleteEdge) {
      onDeleteEdge(id)
    }
  }

  const handleEdgeMouseEnter = () => {
    if (edgeLeaveTimeoutRef.current) {
      window.clearTimeout(edgeLeaveTimeoutRef.current)
      edgeLeaveTimeoutRef.current = null
    }
    setIsEdgeHovered(true)
  }

  const handleEdgeMouseLeave = () => {
    // Small delay so moving from the edge to the label/button doesn't flicker.
    edgeLeaveTimeoutRef.current = window.setTimeout(() => {
      setIsEdgeHovered(false)
      edgeLeaveTimeoutRef.current = null
    }, 60)
  }

  useEffect(() => {
    return () => {
      if (edgeLeaveTimeoutRef.current) {
        window.clearTimeout(edgeLeaveTimeoutRef.current)
        edgeLeaveTimeoutRef.current = null
      }
    }
  }, [])

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <g onMouseEnter={handleEdgeMouseEnter} onMouseLeave={handleEdgeMouseLeave}>
            <BaseEdge
              id={id}
              path={edgePath}
              className="transition-colors duration-200"
              style={{
                strokeWidth: 2,
                stroke: isHovered
                  ? 'var(--primary)'
                  : selected
                    ? 'var(--primary)'
                    : 'var(--border)',
              }}
            />
          </g>
        </ContextMenuTrigger>
        <EdgeActionPopover onDeleteEdge={handleDeleteEdge} />
      </ContextMenu>

      <EdgeLabelRenderer>
        {isHovered && (
          <div
            className="absolute"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            onMouseEnter={() => setIsLabelHovered(true)}
            onMouseLeave={() => setIsLabelHovered(false)}
          >
            <InsertNodePopover
              open={showAddMenu}
              onOpenChange={setShowAddMenu}
              onSelect={handleAddNode}
              trigger={
                <Button
                  variant="outline"
                  size="icon-xs"
                  onClick={(event) => event.stopPropagation()}
                  className="hover:bg-muted active:bg-accent rounded-none border-(--border)"
                  title="Insert node"
                  aria-label="Insert node"
                >
                  <Plus className="size-3 stroke-[2]" />
                </Button>
              }
            />
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  )
}
