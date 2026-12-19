import { Panel } from '@xyflow/react'
import { Redo2, Undo2 } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

export interface WorkflowHistoryControlsProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  className?: string
}

export function WorkflowHistoryControls({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  className,
}: WorkflowHistoryControlsProps) {
  return (
    <Panel position="top-left" className="m-3">
      <div
        className={cn(
          'bg-background flex items-center gap-1 rounded-none border border-(--border) p-1 text-(--sea-ink) shadow-none select-none',
          className,
        )}
        role="toolbar"
        aria-label="Workflow history controls"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-none hover:bg-(--muted) active:bg-(--accent)"
          aria-label="Undo"
          title="Undo (Ctrl+Z / ⌘Z)"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 className="size-4 stroke-[1.75]" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-none hover:bg-(--muted) active:bg-(--accent)"
          aria-label="Redo"
          title="Redo (Ctrl+Y / ⌘⇧Z)"
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 className="size-4 stroke-[1.75]" />
        </Button>
      </div>
    </Panel>
  )
}
