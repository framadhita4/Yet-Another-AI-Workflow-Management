import type { ReactNode } from 'react'

import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import { motion, useReducedMotion } from 'motion/react'

import { cn } from '#/lib/utils'

import { Typography } from '../typography'

export const EASE_OUT = [0.2, 0, 0.2, 1] as const

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, ease: EASE_OUT },
}

export const staggerContainer = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
}

export const staggerItem = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.24, ease: EASE_OUT },
}

export const statePanelVariants = cva('flex w-full border bg-background', {
  variants: {
    variant: {
      empty: 'border-border',
      error: 'border-destructive/40',
    },
    size: {
      compact: 'p-4',
      default: 'min-h-44 px-6 py-24',
    },
    align: {
      start: 'items-start justify-start',
      center: 'items-center justify-center',
    },
  },
  defaultVariants: {
    variant: 'empty',
    size: 'default',
    align: 'center',
  },
})

export const stateContentVariants = cva('flex max-w-lg flex-col text-left', {
  variants: {
    size: {
      compact: 'gap-3',
      default: 'gap-4',
    },
    layout: {
      stacked: '',
      inline: 'max-w-2xl flex-row items-start gap-6',
    },
  },
  defaultVariants: {
    size: 'default',
    layout: 'stacked',
  },
})

export type StateVariant = 'empty' | 'error'

export type StatePanelBaseProps = {
  title: string
  description?: ReactNode
  icon?: ReactNode
  image?: ReactNode
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  className?: string
  contentClassName?: string
} & VariantProps<typeof statePanelVariants> &
  Pick<VariantProps<typeof stateContentVariants>, 'layout'>

export function useMotionEnabled() {
  return !useReducedMotion()
}

export function StateIconFrame({
  children,
  variant,
}: {
  children: ReactNode
  variant: StateVariant
}) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      className={cn(
        'border-border bg-muted grid place-items-center border p-4',
        variant === 'error' && 'border-destructive/40',
      )}
      aria-hidden
      initial={motionEnabled ? { opacity: 0, scale: 0.92 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

export function StatePanel({
  variant,
  title,
  description,
  icon,
  image,
  primaryAction,
  secondaryAction,
  size = 'default',
  layout = 'stacked',
  align = 'center',
  className,
  contentClassName,
}: StatePanelBaseProps & { variant: StateVariant }) {
  const motionEnabled = useMotionEnabled()
  const compact = size === 'compact'
  const visual = image ?? icon
  const hasActions = Boolean(primaryAction || secondaryAction)

  return (
    <motion.div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(statePanelVariants({ variant, size, align }), className)}
      initial={motionEnabled ? fadeUp.initial : false}
      animate={fadeUp.animate}
      transition={fadeUp.transition}
    >
      <motion.div
        className={cn(
          stateContentVariants({ size, layout }),
          compact && layout === 'stacked' && 'items-center',
          contentClassName,
        )}
        variants={motionEnabled ? staggerContainer : undefined}
        initial={motionEnabled ? 'initial' : false}
        animate="animate"
      >
        {visual ? (
          <motion.div
            className={cn(
              'shrink-0',
              compact && layout === 'stacked' ? 'self-center' : 'self-start',
            )}
            aria-hidden
            variants={motionEnabled ? staggerItem : undefined}
          >
            {visual}
          </motion.div>
        ) : null}

        <motion.div
          className={cn(
            'flex flex-col gap-2',
            compact && layout === 'stacked' && 'items-center text-center',
          )}
          variants={motionEnabled ? staggerItem : undefined}
        >
          <Typography variant="body1" className="text-foreground font-semibold">
            {title}
          </Typography>

          {description ? (
            <Typography variant="caption" className="text-muted-foreground block max-w-prose">
              {description}
            </Typography>
          ) : null}

          {hasActions ? (
            <motion.div
              className={cn(
                'flex flex-col gap-2 pt-2',
                compact && layout === 'stacked' && 'items-center',
              )}
            >
              {primaryAction}
              {secondaryAction}
            </motion.div>
          ) : null}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
