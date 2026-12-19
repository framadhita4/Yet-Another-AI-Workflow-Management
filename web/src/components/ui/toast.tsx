import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
  XCircleIcon,
  XIcon,
} from 'lucide-react'

import type { ToastVariant } from '#/lib/toast'
import { cn } from '#/lib/utils'

const toastVariants = cva(
  [
    'pointer-events-auto',
    'w-[360px] max-w-[calc(100vw-2rem)]',
    'border border-l-4 rounded-none',
    'bg-background',
    'px-4 py-3',
    'text-sm text-(--sea-ink)',
    'shadow-lg',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'border-(--border) border-l-(--primary)',
        info: 'border-(--border) border-l-(--primary)',
        success: 'border-(--border) border-l-(--success)',
        warning: 'border-(--border) border-l-(--warning)',
        destructive: 'border-(--border) border-l-(--destructive)',
        loading: 'border-(--border) border-l-(--primary)',
      } satisfies Record<ToastVariant, string>,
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
  loading: Loader2Icon,
} satisfies Record<ToastVariant, React.ComponentType<{ className?: string }>>

const toastIconVariants = cva(['mt-0.5 size-4 shrink-0'], {
  variants: {
    variant: {
      default: 'text-(--primary)',
      info: 'text-(--primary)',
      success: 'text-(--success)',
      warning: 'text-(--warning)',
      destructive: 'text-(--destructive)',
      loading: 'text-(--primary) animate-spin',
    } satisfies Record<ToastVariant, string>,
  },
  defaultVariants: {
    variant: 'default',
  },
})

export type ToastProps = React.ComponentProps<'div'> &
  VariantProps<typeof toastVariants> & {
    title?: React.ReactNode
    description?: React.ReactNode
    action?: React.ReactNode
    onClose?: () => void
    visible?: boolean
  }

function Toast({
  className,
  variant,
  title,
  description,
  action,
  onClose,
  visible,
  ...props
}: ToastProps) {
  const Icon = ICONS[(variant ?? 'default') as ToastVariant]

  const animationClass =
    visible === undefined
      ? 'animate-toast-enter'
      : visible
        ? 'animate-toast-enter'
        : 'animate-toast-exit'

  return (
    <div
      data-slot="toast"
      role={variant === 'destructive' ? 'alert' : 'status'}
      aria-live={variant === 'destructive' ? 'assertive' : 'polite'}
      className={cn(toastVariants({ variant }), animationClass, className)}
      {...props}
    >
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
        <Icon className={toastIconVariants({ variant })} />

        <div className="min-w-0">
          {title ? (
            <div data-slot="toast-title" className="truncate text-sm leading-5 font-semibold">
              {title}
            </div>
          ) : null}
          {description ? (
            <div
              data-slot="toast-description"
              className="mt-0.5 text-sm leading-5 text-(--sea-ink-soft)"
            >
              {description}
            </div>
          ) : null}
          {action ? (
            <div data-slot="toast-action" className="mt-2.5 flex items-center gap-2">
              {action}
            </div>
          ) : null}
        </div>

        {onClose ? (
          <button
            type="button"
            data-slot="toast-close"
            aria-label="Dismiss notification"
            className={cn(
              'inline-flex size-7 cursor-pointer items-center justify-center rounded-none',
              'hover:bg-muted/80 text-(--sea-ink-soft) transition-colors hover:text-(--sea-ink)',
              'focus-visible:ring-2 focus-visible:ring-(--primary)/60 focus-visible:outline-none',
            )}
            onClick={onClose}
          >
            <XIcon className="size-4" />
          </button>
        ) : (
          <span className="size-7" />
        )}
      </div>
    </div>
  )
}

export { Toast, toastVariants }
