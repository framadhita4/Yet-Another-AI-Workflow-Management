import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { Repeat } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function LoopNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'loop') return null
  const typed = data

  const itemPort = typed.outputs.find((p) => p.label === 'item') ?? typed.outputs[0]
  const donePort = typed.outputs.find((p) => p.label === 'done') ?? typed.outputs[1]

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-orange-500' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-orange-500" />

        <header className="relative border-b border-(--border) bg-(--muted)/20 py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <Repeat className="size-4 text-orange-600" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {typed.parameters.itemVariable}
              </div>
            </div>
            <Badge variant="secondary" className="h-4 px-1 py-0 font-mono text-[9px]">
              {typed.parameters.parallel ? 'parallel' : 'serial'}
            </Badge>
          </div>

          <NodeHandle
            id={typed.inputs[0]?.id ?? 'port_array'}
            position={Position.Left}
            type="target"
            isNodeSelected={selected}
          />
        </header>

        <div className="py-2">
          {/* Done Output Row */}
          <div className="relative flex h-7 items-center justify-end pr-3 pl-4">
            <span className={cn('font-mono text-[10px] leading-none', 'text-(--sea-ink-soft)')}>
              done
            </span>
            <NodeHandle
              id={donePort.id}
              position={Position.Right}
              type="source"
              isNodeSelected={selected}
            />
          </div>
          {/* Loop / Item Output Row */}
          <div className="relative flex h-7 items-center justify-end pr-3 pl-4">
            <span className={cn('font-mono text-[10px] leading-none', 'text-(--sea-ink-soft)')}>
              loop
            </span>
            <NodeHandle
              id={itemPort.id}
              position={Position.Right}
              type="source"
              isNodeSelected={selected}
            />
          </div>
        </div>
      </div>
    </AnimatedNodeWrapper>
  )
}

export default LoopNode
