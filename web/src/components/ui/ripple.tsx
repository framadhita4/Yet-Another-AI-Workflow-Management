import { cloneElement, isValidElement, useState } from 'react'

type RippleChildProps = {
  className?: string
  onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void
  children?: React.ReactNode
}

interface RippleProps {
  children: React.ReactElement<RippleChildProps>
  className?: string
  color?: string
  durationMultiplier?: number
  onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void
  disabled?: boolean
}

interface Ripple {
  id: string
  x: number
  y: number
  size: number
  duration: number
}

const Ripple = ({
  children,
  className = '',
  color = 'currentColor',
  durationMultiplier = 1.5,
  onPointerDown,
  disabled,
}: RippleProps) => {
  const [ripples, setRipples] = useState<Array<Ripple>>([])

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const size = Math.max(rect.width, rect.height) * 1.5

    const MIN_DURATION = 300
    const MAX_DURATION = 800
    const scaledDuration = Math.min(MAX_DURATION, Math.max(MIN_DURATION, size * durationMultiplier))

    const newRipple = {
      id: crypto.randomUUID(),
      x,
      y,
      size,
      duration: scaledDuration,
    }

    setRipples((prev) => [...prev, newRipple])

    if (onPointerDown) {
      onPointerDown(e)
    }
  }

  const handleAnimationEnd = (id: string) => {
    // Clean up the ripple element once its animation finishes
    setRipples((prev) => prev.filter((r) => r.id !== id))
  }

  if (!isValidElement(children) || disabled) {
    return children
  }

  const childProps = children.props

  return cloneElement(children, {
    className: ['relative overflow-hidden', childProps.className, className]
      .filter(Boolean)
      .join(' '),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      handlePointerDown(e)
      childProps.onPointerDown?.(e)
      onPointerDown?.(e)
    },
    children: (
      <>
        {childProps.children}
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            onAnimationEnd={() => handleAnimationEnd(ripple.id)}
            style={{
              position: 'absolute',
              top: ripple.y,
              left: ripple.x,
              width: ripple.size,
              height: ripple.size,
              backgroundColor: color,
              opacity: 0.4,
              borderRadius: '50%',
              pointerEvents: 'none', // Critical: ensures clicks pass through the ripple
              animation: `ripple-animation ${ripple.duration}ms linear forwards`,
            }}
          />
        ))}
      </>
    ),
  })
}

export default Ripple
