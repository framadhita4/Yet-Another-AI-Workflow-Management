import { Fragment } from 'react/jsx-runtime'

import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { GitBranch } from 'lucide-react'

import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function ConditionNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'condition') return null

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        <div className="absolute top-0 left-0 h-full w-[3px] bg-amber-500" />

        <div className="flex flex-col gap-4 py-3 pr-3 pl-3">
          <header className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <GitBranch className="size-4 text-amber-700" />
            </div>
            <Typography variant="body1" className="truncate text-sm leading-none font-semibold">
              {data.label}
            </Typography>
          </header>

          <div className="flex flex-col gap-1">
            {data.parameters.map((parameter, parameterIndex) => (
              <Fragment key={parameterIndex}>
                <div className="flex h-fit items-center justify-between">
                  <Typography variant="caption" className="truncate leading-none">
                    Case {parameterIndex + 1}
                  </Typography>
                  <Typography
                    variant="body1"
                    className="truncate text-right text-xs leading-none font-medium uppercase"
                  >
                    {parameter.type.replaceAll('_', ' ')}
                  </Typography>
                </div>

                <NodeHandle
                  id={
                    data.outputs[parameterIndex]?.id ??
                    (parameter.type === 'if'
                      ? 'port_true'
                      : parameter.type === 'else'
                        ? 'port_false'
                        : `port_${parameter.type}_${parameterIndex}`)
                  }
                  position={Position.Right}
                  type="source"
                  isNodeSelected={selected}
                  style={{ top: 62 + parameterIndex * 16 }}
                />
              </Fragment>
            ))}
          </div>
        </div>

        <NodeHandle
          id={data.inputs[0]?.id ?? 'port_in'}
          position={Position.Left}
          type="target"
          isNodeSelected={selected}
          style={{ top: '26px' }}
        />
      </div>
    </AnimatedNodeWrapper>
  )
}

export default ConditionNode
