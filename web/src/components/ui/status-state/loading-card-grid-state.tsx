import type { ReactNode } from 'react'

import { motion } from 'motion/react'

import { cn } from '#/lib/utils'

import { LoadingInlineState } from './loading-inline-state'
import { fadeUp, staggerContainer, staggerItem, useMotionEnabled } from './shared'
import { Skeleton } from './skeleton'

export function LoadingCardSkeleton({ className }: { className?: string }) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      className={cn(
        'border-border bg-background flex min-h-44 w-full flex-col gap-3 border p-4',
        className,
      )}
      aria-hidden
      variants={motionEnabled ? staggerItem : undefined}
    >
      <div className="flex items-start gap-2">
        <Skeleton className="size-9 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
          <Skeleton className="h-4 w-[58%]" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-[82%]" />
        </div>
      </div>
      <Skeleton className="h-5 w-20" />
    </motion.div>
  )
}

const cardGridClassName = 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5'

export function LoadingCardGrid({ count = 5, className }: { count?: number; className?: string }) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      className={cn(cardGridClassName, className)}
      variants={motionEnabled ? staggerContainer : undefined}
      initial={motionEnabled ? 'initial' : false}
      animate="animate"
    >
      {Array.from({ length: count }).map((_, index) => (
        <LoadingCardSkeleton key={`loading-card-${index}`} />
      ))}
    </motion.div>
  )
}

export type LoadingCardGridStateProps = {
  title?: string
  description?: ReactNode
  count?: number
  className?: string
  gridClassName?: string
}

export function LoadingCardGridState({
  title = 'Loading…',
  description,
  count = 5,
  className,
  gridClassName,
}: LoadingCardGridStateProps) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('flex flex-col gap-4', className)}
      initial={motionEnabled ? fadeUp.initial : false}
      animate={fadeUp.animate}
      transition={fadeUp.transition}
    >
      <LoadingInlineState title={title} description={description} />
      <LoadingCardGrid count={count} className={gridClassName} />
    </motion.div>
  )
}
