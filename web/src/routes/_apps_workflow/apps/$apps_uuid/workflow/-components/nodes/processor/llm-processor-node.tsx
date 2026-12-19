import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { BrainCircuit } from 'lucide-react'

import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'
import type { LlmProcessorNodeData } from '#/lib/workflow/types/nodes/processor'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function LlmProcessorNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'llm_processor') return null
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
        <div className="bg-primary absolute top-0 left-0 h-full w-[3px]" />

        {/* Header — output handle is anchored here */}
        <header className="relative py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <BrainCircuit className="text-primary size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {typed.parameters.model}
              </div>
            </div>
          </div>

          {/* Output handle sits at the right edge of the header row */}
          <NodeHandle
            id={typed.outputs[0]?.id}
            position={Position.Right}
            type="source"
            isNodeSelected={selected}
          />

          <NodeHandle
            id={typed.inputs[0]?.id}
            position={Position.Left}
            type="target"
            isNodeSelected={selected}
          />
        </header>

        {/* Input port rows — each row is a positioning context for its handle */}
        <div className="">
          {typed.inputs.slice(1).map((input) => (
            <div key={input.id} className="relative flex h-7 items-center pr-3 pl-4 last:border-0">
              <NodeHandle
                id={input.id}
                position={Position.Left}
                type="target"
                isNodeSelected={selected}
              />
              <span className={cn('font-mono text-[10px] leading-none', 'text-(--sea-ink-soft)')}>
                {input.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AnimatedNodeWrapper>
  )
}

export default LlmProcessorNode
