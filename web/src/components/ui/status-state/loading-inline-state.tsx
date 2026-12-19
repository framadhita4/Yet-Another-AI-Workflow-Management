import type { ReactNode } from 'react'

import { Loader2Icon } from 'lucide-react'
import { motion } from 'motion/react'

import { cn } from '#/lib/utils'

import { Typography } from '../typography'
import { EASE_OUT, useMotionEnabled } from './shared'

export type LoadingInlineStateProps = {
  title: string
  description?: ReactNode
  className?: string
}

export function LoadingInlineState({ title, description, className }: LoadingInlineStateProps) {
  const motionEnabled = useMotionEnabled()

  return (
    <motion.div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('flex items-center gap-3', className)}
      initial={motionEnabled ? { opacity: 0, x: -6 } : false}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
    >
      <motion.div
        animate={motionEnabled ? { rotate: 360 } : undefined}
        transition={motionEnabled ? { duration: 0.9, ease: 'linear', repeat: Infinity } : undefined}
      >
        <Loader2Icon className="text-primary size-4 shrink-0" />
      </motion.div>
      <div className="min-w-0">
        <Typography variant="body2" className="text-foreground font-medium">
          {title}
        </Typography>
        {description ? (
          <Typography variant="caption" className="text-muted-foreground block">
            {description}
          </Typography>
        ) : null}
      </div>
    </motion.div>
  )
}
