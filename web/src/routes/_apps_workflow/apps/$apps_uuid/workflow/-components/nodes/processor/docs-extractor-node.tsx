import type { Node, NodeProps } from '@xyflow/react'
import { Position } from '@xyflow/react'
import { FileSearch2 } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import AnimatedNodeWrapper from '../../animated-node-wrapper'
import NodeHandle from '../../node-handle'

type WorkflowRfNode = Node<WorkflowNodeData, WorkflowNodeType>

function DocsExtractorNode({ data, selected }: NodeProps<WorkflowRfNode>) {
  if (data.type !== 'docs_extractor') return null
  const typed = data

  const sourceCount = typed.parameters.sources.length
  const firstSource = typed.parameters.sources[0]
  const sourcePreview =
    firstSource.type === 'url' && firstSource.value
      ? firstSource.value.replace(/^https?:\/\//, '').split('/')[0]
      : firstSource.type === 'file_upload'
        ? 'file upload'
        : firstSource.type === 'variable'
          ? firstSource.value || 'variable'
          : 'no source'

  return (
    <AnimatedNodeWrapper id={data.id}>
      <div
        className={cn(
          'tp-node bg-background relative w-[240px] rounded-none border border-(--border) text-(--sea-ink)',
          'cursor-default transition-colors select-none',
          selected ? 'border-primary' : '',
        )}
      >
        {/* Amber accent stripe — distinct from blue (processor) and violet (KB) */}
        <div className="absolute top-0 left-0 h-full w-[3px] bg-amber-500" />

        <header className="relative py-3 pr-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center border border-(--border) bg-(--muted)">
              <FileSearch2 className="size-4 text-amber-600" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm leading-none font-semibold">{typed.label}</div>
              <div className="mt-1 truncate font-mono text-[10px] leading-none text-(--sea-ink-soft)">
                {sourcePreview}
              </div>
            </div>
            <Badge variant="secondary" className="shrink-0 font-mono">
              {typed.parameters.outputFormat}
            </Badge>
          </div>

          {/* Source count badge row */}
          {sourceCount > 1 && (
            <div className="mt-2 flex items-center gap-1">
              <span className="font-mono text-[10px] text-(--sea-ink-soft)">
                +{sourceCount - 1} more source{sourceCount > 2 ? 's' : ''}
              </span>
              {typed.parameters.chunking && (
                <Badge variant="outline" className="ml-auto font-mono text-[9px]">
                  chunked
                </Badge>
              )}
            </div>
          )}

          {/* Output handle — content */}
          <NodeHandle
            id={typed.outputs[0]?.id}
            position={Position.Right}
            type="source"
            isNodeSelected={selected}
          />

          {/* Input handle */}
          <NodeHandle
            id={typed.inputs[0]?.id}
            position={Position.Left}
            type="target"
            isNodeSelected={selected}
          />
        </header>

        {/* Additional output port rows */}
        <div className="">
          {typed.outputs.slice(1).map((output) => (
            <div
              key={output.id}
              className="relative flex h-7 items-center justify-end pr-3 pl-4 last:border-0"
            >
              <NodeHandle
                id={output.id}
                position={Position.Right}
                type="source"
                isNodeSelected={selected}
              />
              <span className={cn('font-mono text-[10px] leading-none', 'text-(--sea-ink-soft)')}>
                {output.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AnimatedNodeWrapper>
  )
}

export default DocsExtractorNode
