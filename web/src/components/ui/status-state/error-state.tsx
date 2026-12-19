import { AlertCircleIcon } from 'lucide-react'

import type { StatePanelBaseProps } from './shared'
import { StateIconFrame, StatePanel } from './shared'

export type ErrorStateProps = Omit<StatePanelBaseProps, 'align' | 'variant'> & {
  align?: 'start' | 'center'
  showDefaultIcon?: boolean
}

export function ErrorState({ icon, image, showDefaultIcon = true, ...props }: ErrorStateProps) {
  const resolvedIcon =
    icon ??
    (showDefaultIcon && !image ? (
      <StateIconFrame variant="error">
        <AlertCircleIcon className="text-destructive size-8" />
      </StateIconFrame>
    ) : undefined)

  return <StatePanel variant="error" icon={resolvedIcon} image={image} {...props} />
}
