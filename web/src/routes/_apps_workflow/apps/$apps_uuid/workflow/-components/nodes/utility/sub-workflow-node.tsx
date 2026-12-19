import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { Workflow } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function SubWorkflowNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'sub_workflow') return null

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-indigo-600 dark:bg-indigo-500" />

        <header className="py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <Workflow className="size-4 text-indigo-700 dark:text-indigo-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{data.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {data.parameters.workflowName || 'Select Workflow'}
              </div>
            </div>
            {data.parameters.inheritContext && (
              <Badge variant="secondary" className="font-mono text-[10px]">
                inherit
              </Badge>
            )}
          </div>
        </header>

        <NodeHandle
          id={data.inputs[0]?.id ?? 'port_in'}
          position={Position.Left}
          type="target"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
        <NodeHandle
          id={data.outputs[0]?.id ?? 'port_out'}
          position={Position.Right}
          type="source"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default SubWorkflowNode
