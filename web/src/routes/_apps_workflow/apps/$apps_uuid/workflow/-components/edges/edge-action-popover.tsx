import React from 'react'

import { Trash2 } from 'lucide-react'

import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
} from '#/components/ui/context-menu'

interface EdgeActionPopoverProps {
  onDeleteEdge: (event: React.MouseEvent) => void
}

function EdgeActionPopover({ onDeleteEdge }: EdgeActionPopoverProps) {
  return (
    <ContextMenuContent className="w-48">
      <ContextMenuLabel>Edge Actions</ContextMenuLabel>
      <ContextMenuSeparator />
      <ContextMenuItem
        startIcon={<Trash2 className="size-4" />}
        onClick={onDeleteEdge}
        color="destructive"
      >
        <span>Delete Edge</span>
      </ContextMenuItem>
    </ContextMenuContent>
  )
}

export default EdgeActionPopover
