import type { ReactNode } from 'react'

import { motion } from 'motion/react'

import { cn } from '#/lib/utils'

import { LoadingInlineState } from './loading-inline-state'
import { EASE_OUT, fadeUp, staggerContainer, staggerItem, useMotionEnabled } from './shared'
import { Skeleton } from './skeleton'

const canvasNodePlacements = [
  { className: 'left-[10%] top-[24%] h-14 w-44' },
  { className: 'left-[38%] top-[52%] h-14 w-48' },
  { className: 'left-[62%] top-[28%] h-14 w-40' },
] as const

export function LoadingCanvasSkeleton({ className }: { className?: string }) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      className={cn('bg-muted/15 relative min-h-96 w-full flex-1 overflow-hidden', className)}
      aria-hidden
      variants={motionEnabled ? staggerContainer : undefined}
      initial={motionEnabled ? 'initial' : false}
      animate="animate"
    >
      <motion.div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--border) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        animate={motionEnabled ? { opacity: [0.3, 0.5, 0.3] } : undefined}
        transition={
          motionEnabled ? { duration: 2.4, ease: 'easeInOut', repeat: Infinity } : undefined
        }
      />

      <Skeleton className="absolute top-[38%] left-[22%] h-0.5 w-[22%] rotate-18" />
      <Skeleton className="absolute top-[42%] left-[50%] h-0.5 w-[18%] -rotate-12" />

      {canvasNodePlacements.map((node, index) => (
        <motion.div
          key={`canvas-node-${index}`}
          className={cn('border-border bg-background absolute border p-3', node.className)}
          variants={motionEnabled ? staggerItem : undefined}
        >
          <div className="flex items-start gap-2">
            <Skeleton className="size-8 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          </div>
        </motion.div>
      ))}

      <Skeleton className="border-border absolute right-4 bottom-4 h-20 w-28 border" />
    </motion.div>
  )
}

export type LoadingCanvasStateProps = {
  title?: string
  description?: ReactNode
  className?: string
}

export function LoadingCanvasState({
  title = 'Loading…',
  description,
  className,
}: LoadingCanvasStateProps) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('relative flex h-full min-h-0 w-full flex-1 flex-col', className)}
      initial={motionEnabled ? fadeUp.initial : false}
      animate={fadeUp.animate}
      transition={fadeUp.transition}
    >
      <motion.div
        className="border-border bg-background/95 absolute top-4 left-4 z-10 border px-3 py-2 shadow-sm"
        initial={motionEnabled ? { opacity: 0, y: -4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
      >
        <LoadingInlineState title={title} description={description} />
      </motion.div>
      <LoadingCanvasSkeleton className="flex-1" />
    </motion.div>
  )
}
