import type { HandleProps, Position } from '@xyflow/react'
import { Handle } from '@xyflow/react'
import { PlusIcon } from 'lucide-react'

import { cn } from '#/lib/utils'

type NodeHandleProps = Omit<HandleProps, 'position' | 'type'> & {
  position: Position
  type: 'source' | 'target'
  isNodeSelected?: boolean
}

const handlePositionClasses = {
  top: 'top-0 h-0.5 w-2 translate-y-1/2',
  right: 'right-0 w-0.5 h-2 translate-x-1/2',
  bottom: 'bottom-0 h-0.5 w-2 translate-y-1/2',
  left: 'left-0 w-0.5 h-2 -translate-x-1/2',
}

function NodeHandle({ className, position, type, isNodeSelected, ...props }: NodeHandleProps) {
  return (
    <Handle
      {...props}
      position={position}
      type={type}
      className={cn('flex items-center justify-center', className)}
    >
      <div
        className={cn(
          isNodeSelected ? 'bg-primary' : 'bg-black dark:bg-white',
          handlePositionClasses[position],
        )}
      />
      <div
        className={cn(
          'bg-foreground text-background absolute size-3.5 rounded-none transition-opacity duration-100',
          'flex items-center justify-center border border-(--border) opacity-0 group-hover:opacity-100',
          isNodeSelected
            ? 'bg-primary text-primary-foreground border-primary opacity-100'
            : 'opacity-0',
        )}
      >
        <PlusIcon className="size-2.5 stroke-[2.5]" />
      </div>
    </Handle>
  )
}

export default NodeHandle
