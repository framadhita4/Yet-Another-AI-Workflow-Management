import {
  Panel,
  useOptionsStore,
  useReactFlow,
  useReactFlowStoreApi,
  useViewport,
} from '@xyflow/react'
import { Lock, Minus, Plus, Scan, Unlock } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

export interface WorkflowCanvasControlsProps {
  className?: string
  position?:
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
    | 'top-center'
    | 'bottom-center'
  showInteractiveToggle?: boolean
}

export function WorkflowCanvasControls({
  className,
  position = 'bottom-right',
  showInteractiveToggle = true,
}: WorkflowCanvasControlsProps) {
  const { optionsStore } = useReactFlowStoreApi()
  const { zoomIn, zoomOut, fitView, zoomTo } = useReactFlow()
  const { zoom } = useViewport()

  const isInteractive = useOptionsStore(
    (s) => s.nodesDraggable && s.nodesConnectable && s.elementsSelectable,
  )
  const minZoom = useOptionsStore((s) => s.minZoom)
  const maxZoom = useOptionsStore((s) => s.maxZoom)
  const minZoomReached = zoom <= minZoom
  const maxZoomReached = zoom >= maxZoom

  const zoomPercent = Math.round(zoom * 100)

  const handleToggleInteractive = () => {
    optionsStore.setState({
      nodesDraggable: !isInteractive,
      nodesConnectable: !isInteractive,
      elementsSelectable: !isInteractive,
    })
  }

  return (
    <Panel position={position} className={cn('m-3', className)}>
      <div
        className="bg-background flex flex-col rounded-none border border-(--border) text-(--sea-ink) shadow-none select-none"
        role="toolbar"
        aria-label="Workflow canvas controls"
      >
        {/* Zoom In */}
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="icon-sm"
          onClick={() => zoomIn({ duration: 150 })}
          disabled={maxZoomReached}
          title="Zoom In (Ctrl++)"
          aria-label="Zoom In"
        >
          <Plus className="size-4 stroke-[1.75]" />
        </Button>

        {/* Zoom Readout / Reset Zoom to 100% */}
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="xs"
          onClick={() => zoomTo(1, { duration: 150 })}
          className="h-7 w-8 justify-center px-0.5 font-mono text-[10px]"
          title="Reset zoom to 100%"
          aria-label={`Zoom level: ${zoomPercent}%. Click to reset to 100%`}
        >
          {zoomPercent}%
        </Button>

        {/* Zoom Out */}
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="icon-sm"
          onClick={() => zoomOut({ duration: 150 })}
          disabled={minZoomReached}
          title="Zoom Out (Ctrl+-)"
          aria-label="Zoom Out"
        >
          <Minus className="size-4 stroke-[1.75]" />
        </Button>

        {/* Fit to View */}
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="icon-sm"
          onClick={() => fitView({ duration: 200, padding: 0.2 })}
          title="Fit to Screen"
          aria-label="Fit to Screen"
        >
          <Scan className="size-4 stroke-[1.75]" />
        </Button>

        {/* Interactivity Lock / Unlock Toggle */}
        {showInteractiveToggle && (
          <Button
            type="button"
            variant="outline"
            color={isInteractive ? 'secondary' : 'destructive'}
            size="icon-sm"
            onClick={handleToggleInteractive}
            // className={cn(
            //   'rounded-none',
            //   isInteractive
            //     ? 'hover:bg-(--muted) active:bg-(--accent)'
            //     : 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400',
            // )}
            title={isInteractive ? 'Lock Canvas' : 'Unlock Canvas'}
            aria-label={isInteractive ? 'Lock Canvas' : 'Unlock Canvas'}
          >
            {isInteractive ? (
              <Unlock className="size-3.5 stroke-[1.75]" />
            ) : (
              <Lock className="size-3.5 stroke-[1.75]" />
            )}
          </Button>
        )}
      </div>
    </Panel>
  )
}
