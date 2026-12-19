import type { ReactNode } from 'react'

import { cva } from 'class-variance-authority'
import { Loader2Icon } from 'lucide-react'
import { motion } from 'motion/react'

import { cn } from '#/lib/utils'

import { Typography } from '../typography'
import { fadeUp, staggerContainer, staggerItem, useMotionEnabled } from './shared'
import { Skeleton } from './skeleton'

const loadingPanelVariants = cva('relative flex w-full overflow-hidden border bg-muted/20', {
  variants: {
    size: {
      compact: 'min-h-32 p-4',
      default: 'min-h-44 p-6',
    },
    align: {
      start: 'items-start justify-start',
      center: 'items-center justify-center',
    },
  },
  defaultVariants: {
    size: 'default',
    align: 'center',
  },
})

function LoadingSpinner({ className }: { className?: string }) {
  const motionEnabled = useMotionEnabled()

  return (
    <div className={cn('relative grid size-12 place-items-center', className)} aria-hidden>
      <div className="border-primary/15 absolute inset-0 border" />
      <motion.div
        className="border-muted border-t-primary absolute inset-0 border-2"
        animate={motionEnabled ? { rotate: 360 } : undefined}
        transition={motionEnabled ? { duration: 0.9, ease: 'linear', repeat: Infinity } : undefined}
      />
      <motion.div
        animate={motionEnabled ? { scale: [1, 1.06, 1], opacity: [0.85, 1, 0.85] } : undefined}
        transition={
          motionEnabled ? { duration: 1.2, ease: 'easeInOut', repeat: Infinity } : undefined
        }
      >
        <Loader2Icon className="text-primary relative size-5" />
      </motion.div>
    </div>
  )
}

function LoadingShimmerBar() {
  const motionEnabled = useMotionEnabled()

  return (
    <div className="bg-primary/20 absolute inset-x-0 top-0 h-0.5 overflow-hidden" aria-hidden>
      <motion.div
        className="bg-primary/80 h-full w-1/3"
        animate={motionEnabled ? { x: ['-120%', '360%'] } : { x: 0 }}
        transition={
          motionEnabled ? { duration: 1.6, ease: 'easeInOut', repeat: Infinity } : undefined
        }
      />
    </div>
  )
}

export type LoadingPanelStateProps = {
  title?: string
  description?: ReactNode
  size?: 'compact' | 'default'
  align?: 'start' | 'center'
  layout?: 'stacked' | 'inline'
  className?: string
}

export function LoadingPanelState({
  title = 'Loading…',
  description,
  size = 'default',
  align = 'center',
  layout = 'stacked',
  className,
}: LoadingPanelStateProps) {
  const motionEnabled = useMotionEnabled()
  const compact = size === 'compact'
  const inline = layout === 'inline'

  return (
    <motion.div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn(loadingPanelVariants({ size, align }), 'border-border', className)}
      initial={motionEnabled ? fadeUp.initial : false}
      animate={fadeUp.animate}
      transition={fadeUp.transition}
    >
      <LoadingShimmerBar />

      <motion.div
        className={cn(
          'flex w-full max-w-lg flex-col gap-4',
          inline ? 'flex-row items-center' : 'items-center text-center',
          align === 'start' && !inline && 'items-start text-left',
        )}
        variants={motionEnabled ? staggerContainer : undefined}
        initial={motionEnabled ? 'initial' : false}
        animate="animate"
      >
        <motion.div variants={motionEnabled ? staggerItem : undefined}>
          <LoadingSpinner className={cn(inline && 'shrink-0')} />
        </motion.div>

        <motion.div
          className={cn('flex flex-col gap-2', inline && 'min-w-0 flex-1 text-left')}
          variants={motionEnabled ? staggerItem : undefined}
        >
          <Typography variant="body1" className="text-foreground font-semibold">
            {title}
          </Typography>

          {description ? (
            <Typography variant="caption" className="text-muted-foreground block max-w-prose">
              {description}
            </Typography>
          ) : (
            <motion.div
              className={cn('flex flex-col gap-2', !compact && 'pt-1')}
              variants={motionEnabled ? staggerContainer : undefined}
              initial={motionEnabled ? 'initial' : false}
              animate="animate"
            >
              <motion.div variants={motionEnabled ? staggerItem : undefined}>
                <Skeleton className={cn('h-3', compact ? 'w-40' : 'w-52')} />
              </motion.div>
              {!compact ? (
                <motion.div variants={motionEnabled ? staggerItem : undefined}>
                  <Skeleton className="h-3 w-36" />
                </motion.div>
              ) : null}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
