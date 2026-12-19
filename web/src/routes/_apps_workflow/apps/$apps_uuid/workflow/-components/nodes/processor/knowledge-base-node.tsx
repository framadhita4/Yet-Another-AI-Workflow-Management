import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { Database } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'
import type { KnowledgeBaseNodeData } from '#/lib/workflow/types/nodes/processor'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function KnowledgeBaseNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'knowledge_base') return null
  const typed = data

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-violet-600" />

        <header className="py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <Database className="size-4 text-violet-700" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {typed.parameters.collectionName || 'No collection selected'}
              </div>
            </div>
            {/* <Badge variant="secondary" className="font-mono">
              topK {typed.parameters.topK}
            </Badge> */}
          </div>
        </header>

        <NodeHandle
          id={typed.outputs[0]?.id ?? 'port_context'}
          position={Position.Right}
          type="source"
          isNodeSelected={selected}
          style={{ top: '50%' }}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default KnowledgeBaseNode
