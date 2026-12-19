import type { ReactNode } from 'react'

import { BracesIcon } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '#/components/ui/tooltip'
import { cn } from '#/lib/utils'

import type { VariableBadgeProps } from './-utils/types'

function resolveTooltipContent({ variable, tooltipConfig }: VariableBadgeProps): ReactNode {
  if (typeof tooltipConfig?.content === 'function') {
    return tooltipConfig.content(variable)
  }

  if (tooltipConfig?.content) {
    return tooltipConfig.content
  }

  const showSource = tooltipConfig?.showSource !== false
  const showNodeName = tooltipConfig?.showNodeName !== false
  const showType = tooltipConfig?.showType !== false
  const shouldShowMeta = showSource || showNodeName || showType

  if (!shouldShowMeta && !variable.description) {
    return <span className="font-medium text-white">{variable.name}</span>
  }

  return (
    <div className="flex min-w-36 flex-col gap-1">
      <span className="font-medium text-white">{variable.name}</span>
      {variable.description ? (
        <span className="text-[11px] leading-4 text-white/80">{variable.description}</span>
      ) : null}
      <div className="flex flex-col gap-1 text-[11px] text-white/80">
        {showSource ? <span>Source: {variable.source}</span> : null}
        {showNodeName && variable.nodeName ? <span>Node: {variable.nodeName}</span> : null}
        {showType && variable.type ? <span>Type: {variable.type}</span> : null}
      </div>
    </div>
  )
}

function VariableBadge({ variable, tooltipConfig, className, ...props }: VariableBadgeProps) {
  const Icon = variable.icon ?? BracesIcon
  const badge = (
    <Badge
      data-slot="variable-badge"
      data-variable-id={variable.id}
      contentEditable={false}
      suppressContentEditableWarning
      className={cn(
        'mx-px mt-auto inline-flex max-w-full items-center gap-1 rounded-none border-(--border) bg-(--background-soft) px-1 py-0 align-baseline font-mono text-[11px] tracking-normal text-(--sea-ink) normal-case',
        'data-[selected=true]:ring-primary data-[selected=true]:bg-primary/10 data-[selected=true]:ring-2 data-[selected=true]:ring-offset-1',
        className,
      )}
      {...props}
    >
      <Icon className="size-3 shrink-0" />
      <span className="truncate">{variable.name}</span>
    </Badge>
  )

  if (tooltipConfig?.enabled === false) {
    return badge
  }

  const content = resolveTooltipContent({ variable, tooltipConfig, className })

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{badge}</TooltipTrigger>
        <TooltipContent sideOffset={4}>{content}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { VariableBadge }
