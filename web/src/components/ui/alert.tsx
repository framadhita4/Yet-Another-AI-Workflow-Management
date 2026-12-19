import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  TriangleAlertIcon,
  XCircleIcon,
} from 'lucide-react'

import { cn } from '#/lib/utils'

const alertVariants = cva(
  [
    'relative w-full',
    'flex items-start gap-3',
    'border border-l-4 rounded-none',
    'px-4 py-3',
    'text-sm text-(--sea-ink)',
    '[&>svg]:mt-0.5 [&>svg]:shrink-0 [&>svg]:size-4',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'border-(--primary) bg-(--primary)/5',
        info: 'border-(--primary) bg-(--primary)/5',
        success: 'border-(--success) bg-(--success)/5',
        warning: 'border-(--warning) bg-(--warning)/5',
        destructive: 'border-(--destructive) bg-(--destructive)/5',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

const ICONS = {
  default: TriangleAlertIcon,
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertTriangleIcon,
  destructive: XCircleIcon,
}

const alertIconVariants = cva(['size-4', 'text-(--sea-ink-soft)'], {
  variants: {
    variant: {
      default: 'text-(--primary)',
      info: 'text-(--primary)',
      success: 'text-(--success)',
      warning: 'text-(--warning)',
      destructive: 'text-(--destructive)',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

export type AlertProps = React.ComponentProps<'div'> & VariantProps<typeof alertVariants>

function Alert({ className, variant, children, ...props }: AlertProps) {
  const Icon = ICONS[variant ?? 'default']

  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon className={alertIconVariants({ variant })} />
      <div className="flex-1 flex-col">{children}</div>
    </div>
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<'h5'>) {
  return (
    <h5
      data-slot="alert-title"
      className={cn('min-w-0 text-sm leading-5 font-semibold', className)}
      {...props}
    />
  )
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('min-w-0 text-sm leading-5 text-(--sea-ink-soft) [&_p]:leading-5', className)}
      {...props}
    />
  )
}

export { Alert, AlertDescription, AlertTitle, alertVariants }
