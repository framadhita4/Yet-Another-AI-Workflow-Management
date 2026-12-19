import type { ReactNode } from 'react'

import { LoadingCanvasState } from './loading-canvas-state'
import { LoadingCardGridState } from './loading-card-grid-state'
import { LoadingInlineState } from './loading-inline-state'
import { LoadingPanelState } from './loading-panel-state'

export type LoadingStatePreset = 'panel' | 'card-grid' | 'canvas' | 'inline'

export type LoadingStateProps = {
  preset?: LoadingStatePreset
  title?: string
  description?: ReactNode
  count?: number
  className?: string
  gridClassName?: string
  size?: 'compact' | 'default'
  align?: 'start' | 'center'
  layout?: 'stacked' | 'inline'
}

export function LoadingState({
  preset = 'panel',
  title = 'Loading…',
  description,
  count = 5,
  className,
  gridClassName,
  size = 'default',
  align = 'center',
  layout = 'stacked',
}: LoadingStateProps) {
  switch (preset) {
    case 'card-grid':
      return (
        <LoadingCardGridState
          title={title}
          description={description}
          count={count}
          className={className}
          gridClassName={gridClassName}
        />
      )
    case 'canvas':
      return <LoadingCanvasState title={title} description={description} className={className} />
    case 'inline':
      return <LoadingInlineState title={title} description={description} className={className} />
    default:
      return (
        <LoadingPanelState
          title={title}
          description={description}
          size={size}
          align={align}
          layout={layout}
          className={className}
        />
      )
  }
}
