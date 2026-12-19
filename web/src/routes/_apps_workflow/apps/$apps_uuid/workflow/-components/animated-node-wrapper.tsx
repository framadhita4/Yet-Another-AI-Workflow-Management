import { useLayoutEffect, useRef } from 'react'

import { useUpdateNodeInternals } from '@xyflow/react'
import { gsap } from 'gsap'

import { cn } from '#/lib/utils'

type AnimatedNodeWrapperProps = {
  id: string
  children: React.ReactNode
  className?: string
}

function AnimatedNodeWrapper({ id, children, className }: AnimatedNodeWrapperProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const updateNodeInternals = useUpdateNodeInternals()

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, scale: 0.92 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.35,
          ease: 'power2.out',
          clearProps: 'transform',
          onComplete: () => updateNodeInternals(id),
        },
      )
    }, el)

    return () => ctx.revert()
  }, [id, updateNodeInternals])

  return (
    <div ref={ref} className={cn('group will-change-transform', className)}>
      {children}
    </div>
  )
}

export default AnimatedNodeWrapper
