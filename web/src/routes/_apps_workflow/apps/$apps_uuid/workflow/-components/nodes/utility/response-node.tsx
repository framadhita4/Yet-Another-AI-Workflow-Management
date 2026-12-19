import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { Reply } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function ResponseNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'response') return null
  const typed = data
  const hasCustomResponse = Boolean(typed.parameters.response?.trim())

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-teal-600 dark:bg-teal-500" />

        <header className="py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <Reply className="size-4 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {hasCustomResponse ? 'Custom template' : 'Pass-through output'}
              </div>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px] uppercase">
              {typed.parameters.format || 'TEXT'}
            </Badge>
          </div>
        </header>

        {hasCustomResponse ? (
          <div className="truncate border-t border-(--border) bg-(--muted)/30 px-3 py-1.5 font-mono text-[10px] text-(--sea-ink-soft)">
            {typed.parameters.response}
          </div>
        ) : null}

        <NodeHandle
          id={typed.inputs[0]?.id}
          position={Position.Left}
          type="target"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
        <NodeHandle
          id={typed.outputs[0]?.id}
          position={Position.Right}
          type="source"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default ResponseNode
