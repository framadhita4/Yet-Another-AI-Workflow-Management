import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { AlertTriangle } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

const SCOPE_LABELS = {
  previous: 'Previous node',
  branch: 'Current branch',
  workflow: 'Entire workflow',
} as const

function ErrorHandlerNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'error_handler') return null

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-red-600 dark:bg-red-500" />

        <header className="py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <AlertTriangle className="size-4 text-red-700 dark:text-red-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{data.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {SCOPE_LABELS[data.parameters.scope]}
              </div>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px]">
              {data.parameters.retryCount ?? 0} retries
            </Badge>
          </div>
        </header>

        <NodeHandle
          id={data.inputs[0]?.id ?? 'port_error'}
          position={Position.Left}
          type="target"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
        <NodeHandle
          id={data.outputs[0]?.id ?? 'port_handled'}
          position={Position.Right}
          type="source"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default ErrorHandlerNode
