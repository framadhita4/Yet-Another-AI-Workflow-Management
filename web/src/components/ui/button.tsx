import { useState } from 'react'

import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '#/lib/utils'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-start gap-2 rounded-none text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 cursor-pointer",
  {
    variants: {
      variant: {
        default: '',
        outline: 'border bg-background dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        ghost: '',
        link: 'underline-offset-4 hover:underline',
      },
      color: {
        primary: '',
        secondary: '',
        destructive: '',
        success: '',
      },
      size: {
        default: 'h-12 px-4 py-2 has-[>svg]:px-3',
        xs: "h-8 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-10 gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-12 px-6 has-[>svg]:px-4',
        xl: 'h-fit justify-start px-6 pt-4 pb-12 has-[>svg]:px-5',
        icon: 'size-9 justify-center items-center',
        'icon-xs': "size-6 justify-center items-center [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': "size-8 justify-center items-center [&_svg:not([class*='size-'])]:size-4",
        'icon-lg': 'size-10 justify-center items-center',
      },
    },
    compoundVariants: [
      // solid
      {
        variant: 'default',
        color: 'primary',
        className: 'bg-primary text-primary-foreground hover:bg-primary/80',
      },
      {
        variant: 'default',
        color: 'secondary',
        className: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      },
      {
        variant: 'default',
        color: 'destructive',
        className:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive',
      },
      {
        variant: 'default',
        color: 'success',
        className: 'bg-success text-white hover:bg-success/90 focus-visible:ring-success',
      },

      // outline
      {
        variant: 'outline',
        color: 'primary',
        className: 'border-primary/40 text-primary hover:bg-primary/20',
      },
      {
        variant: 'outline',
        color: 'secondary',
        className:
          'border-secondary/80 text-secondary hover:bg-secondary hover:text-secondary-foreground',
      },
      {
        variant: 'outline',
        color: 'destructive',
        className:
          'border-destructive/40 text-destructive hover:bg-destructive/20 focus-visible:ring-destructive',
      },
      {
        variant: 'outline',
        color: 'success',
        className: 'border-success/40 text-success hover:bg-success/20 focus-visible:ring-success',
      },

      // ghost
      {
        variant: 'ghost',
        color: 'primary',
        className: 'text-primary hover:bg-primary/20',
      },
      {
        variant: 'ghost',
        color: 'secondary',
        className: 'text-foreground hover:bg-secondary/20',
      },
      {
        variant: 'ghost',
        color: 'destructive',
        className: 'text-destructive hover:bg-destructive/20',
      },
      {
        variant: 'ghost',
        color: 'success',
        className: 'text-success hover:bg-success/20',
      },

      // link
      { variant: 'link', color: 'primary', className: 'text-primary' },
      { variant: 'link', color: 'secondary', className: 'text-secondary-foreground' },
      { variant: 'link', color: 'destructive', className: 'text-destructive' },
      { variant: 'link', color: 'success', className: 'text-success' },
    ],
    defaultVariants: {
      variant: 'default',
      color: 'primary',
      size: 'default',
    },
  },
)

const rippleColorMap: Record<ButtonVariant, Partial<Record<ButtonColor, string>>> = {
  default: {
    primary: 'white',
    secondary: 'white',
    destructive: 'white',
    success: 'white',
  },
  outline: {
    primary: 'var(--color-primary)',
    secondary: 'var(--color-secondary)',
    destructive: 'var(--color-destructive)',
    success: 'var(--color-success)',
  },
  ghost: {
    primary: 'var(--color-primary)',
    secondary: 'currentColor',
    destructive: 'var(--color-destructive)',
    success: 'var(--color-success)',
  },
  link: {},
}

type ButtonOwnProps = {
  className?: string
  children?: React.ReactNode
  disabled?: boolean
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  color?: 'primary' | 'secondary' | 'destructive' | 'success'
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'xl' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg'
  asChild?: boolean
  disableRipple?: boolean
  /** @deprecated Use `isLoading` instead */
  loading?: boolean
  isLoading?: boolean
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
}

const buttonLoaderSizeMap = {
  xs: 'size-3',
  sm: 'size-4',
  default: 'size-4',
  lg: 'size-4',
  xl: 'size-4',
  icon: 'size-4',
  'icon-xs': 'size-3',
  'icon-sm': 'size-4',
  'icon-lg': 'size-4',
} as const satisfies Record<NonNullable<ButtonOwnProps['size']>, string>

function ButtonLoader({ size = 'default' }: { size?: ButtonOwnProps['size'] }) {
  return (
    <span
      role="status"
      aria-hidden
      className={cn(
        'border-muted-foreground/30 border-t-primary shrink-0 animate-spin rounded-full border-2',
        buttonLoaderSizeMap[size],
      )}
    />
  )
}

export type ButtonBaseProps = ButtonOwnProps &
  Omit<React.ComponentPropsWithoutRef<'button'>, keyof ButtonOwnProps>

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>
type ButtonColor = NonNullable<VariantProps<typeof buttonVariants>['color']>

type ButtonRipple = {
  id: string
  x: number
  y: number
  size: number
  duration: number
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  color,
  asChild = false,
  disableRipple = false,
  loading = false,
  isLoading,
  startIcon,
  endIcon,
  children,
  disabled,
  onPointerDown,
  ...props
}: ButtonBaseProps) {
  const [ripples, setRipples] = useState<Array<ButtonRipple>>([])

  const Comp = asChild ? Slot.Root : 'button'
  const isLoadingState = isLoading ?? loading
  const isRippleDisabled = disableRipple || disabled || isLoadingState

  const resolvedVariant: ButtonVariant =
    variant === 'destructive' || variant === 'secondary' ? 'default' : variant
  const resolvedColor: ButtonColor =
    color ??
    (variant === 'destructive' ? 'destructive' : variant === 'secondary' ? 'secondary' : 'primary')
  const rippleColor = rippleColorMap[resolvedVariant][resolvedColor] ?? 'currentColor'

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isRippleDisabled) {
      const rect = event.currentTarget.getBoundingClientRect()
      const rippleSize = Math.max(rect.width, rect.height) * 1.5
      const duration = Math.min(800, Math.max(300, rippleSize * 1.5))

      setRipples((currentRipples) => [
        ...currentRipples,
        {
          id: crypto.randomUUID(),
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          size: rippleSize,
          duration,
        },
      ])
    }

    onPointerDown?.(event)
  }

  return (
    <>
      <Comp
        data-slot="button"
        data-variant={variant}
        data-size={size}
        disabled={disabled || isLoadingState}
        className={cn(
          buttonVariants({ variant: resolvedVariant, color: resolvedColor, size, className }),
          !isRippleDisabled && 'relative overflow-hidden',
          isLoadingState && 'cursor-wait',
        )}
        onPointerDown={handlePointerDown}
        {...props}
      >
        {isLoadingState ? (
          <ButtonLoader size={size} />
        ) : (
          startIcon && <span className="inline-flex shrink-0">{startIcon}</span>
        )}
        <Slot.Slottable>{children}</Slot.Slottable>
        {endIcon && <span className="inline-flex shrink-0">{endIcon}</span>}
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            onAnimationEnd={() => {
              setRipples((currentRipples) =>
                currentRipples.filter((currentRipple) => currentRipple.id !== ripple.id),
              )
            }}
            style={{
              position: 'absolute',
              top: ripple.y,
              left: ripple.x,
              width: ripple.size,
              height: ripple.size,
              backgroundColor: rippleColor,
              opacity: 0.4,
              borderRadius: '50%',
              pointerEvents: 'none',
              animation: `ripple-animation ${ripple.duration}ms linear forwards`,
            }}
          />
        ))}
      </Comp>
    </>
  )
}

export { Button, buttonVariants }
