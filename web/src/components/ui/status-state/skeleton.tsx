import { motion } from 'motion/react'

import { cn } from '#/lib/utils'

import { useMotionEnabled } from './shared'

export function Skeleton({ className }: { className?: string }) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      className={cn('bg-muted rounded-none', className)}
      aria-hidden
      animate={motionEnabled ? { opacity: [0.45, 0.85, 0.45] } : { opacity: 0.65 }}
      transition={
        motionEnabled ? { duration: 1.4, ease: 'easeInOut', repeat: Infinity } : undefined
      }
    />
  )
}
