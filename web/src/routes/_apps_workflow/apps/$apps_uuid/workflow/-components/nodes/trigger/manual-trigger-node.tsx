import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { MousePointer2 } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function ManualTriggerNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'manual_trigger') return null
  const typed = data

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[220px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-emerald-600" />

        <header className="py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <MousePointer2 className="size-4 text-emerald-700" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {typed.parameters.inputVariables?.length
                  ? `${typed.parameters.inputVariables.length} workflow inputs`
                  : 'No additional inputs'}
              </div>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px]">
              MANUAL
            </Badge>
          </div>
        </header>

        <NodeHandle
          id={typed.outputs[0]?.id}
          position={Position.Right}
          type="source"
          isNodeSelected={selected}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default ManualTriggerNode
