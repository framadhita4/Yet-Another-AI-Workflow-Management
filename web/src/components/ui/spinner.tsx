import type { ComponentProps } from 'react'

import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import { Loader2Icon } from 'lucide-react'

import { cn } from '#/lib/utils'

import { Typography } from './typography'

const spinnerVariants = cva('flex items-center justify-center', {
  variants: {
    size: {
      xs: 'size-3',
      sm: 'size-4',
      default: 'size-6',
      lg: 'size-8',
      xl: 'size-12',
    },
    color: {
      default: 'text-muted-foreground',
      primary: 'text-primary',
      secondary: 'text-secondary-foreground',
      white: 'text-white',
      inherit: 'text-inherit',
    },
  },
  defaultVariants: {
    size: 'default',
    color: 'default',
  },
})

export interface SpinnerProps
  extends Omit<ComponentProps<'div'>, 'color'>, VariantProps<typeof spinnerVariants> {
  label?: string
  fullPage?: boolean
}

export function Spinner({ className, size, color, label, fullPage, ...props }: SpinnerProps) {
  const spinnerContent = (
    <div
      className={cn(
        spinnerVariants({ color: color }),
        'flex size-fit items-center gap-1',
        className,
      )}
      {...props}
    >
      <Loader2Icon className={cn(spinnerVariants({ size }), 'text-primary animate-spin')} />
      {label && <Typography variant="caption">{label}</Typography>}
      <span className="sr-only">{label || 'Loading...'}</span>
    </div>
  )

  if (fullPage) {
    return (
      <div className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
        {spinnerContent}
      </div>
    )
  }

  return spinnerContent
}
