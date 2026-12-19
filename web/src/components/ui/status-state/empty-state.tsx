import { InboxIcon } from 'lucide-react'

import type { StatePanelBaseProps } from './shared'
import { StateIconFrame, StatePanel } from './shared'

export type EmptyStateProps = Omit<StatePanelBaseProps, 'align' | 'variant'> & {
  align?: 'start' | 'center'
  showDefaultIcon?: boolean
}

export function EmptyState({ icon, image, showDefaultIcon = false, ...props }: EmptyStateProps) {
  const resolvedIcon =
    icon ??
    (showDefaultIcon && !image ? (
      <StateIconFrame variant="empty">
        <InboxIcon className="text-muted-foreground size-8" />
      </StateIconFrame>
    ) : undefined)

  return <StatePanel variant="empty" icon={resolvedIcon} image={image} {...props} />
}
