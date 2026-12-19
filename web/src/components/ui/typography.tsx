import { createElement } from 'react'

import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

import { cn } from '#/lib/utils'

const typographyVariants = cva('text-(--sea-ink)', {
  variants: {
    variant: {
      h1: 'text-5xl font-semibold leading-tight tracking-tight',
      h2: 'text-4xl font-semibold leading-tight tracking-tight',
      h3: 'text-3xl font-semibold leading-snug tracking-tight',
      h4: 'text-2xl font-semibold leading-snug tracking-tight',
      h5: 'text-xl font-semibold leading-normal tracking-tight',
      h6: 'text-lg font-semibold leading-normal tracking-tight',
      body1: 'text-base font-normal leading-relaxed',
      body2: 'text-sm font-normal leading-relaxed text-(--sea-ink-soft)',
      caption: 'text-xs font-normal leading-tight text-(--sea-ink-soft)',
    },
    weight: {
      light: 'font-light',
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
  },
  defaultVariants: {
    variant: 'body1',
  },
})

type TypographyElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div' | 'label'

interface TypographyProps
  extends React.HTMLAttributes<HTMLElement>, VariantProps<typeof typographyVariants> {
  as?: TypographyElement
  children: React.ReactNode
}

function Typography({
  variant = 'body1',
  weight,
  as,
  className,
  children,
  ...props
}: TypographyProps) {
  const elementMap: Record<NonNullable<typeof variant>, TypographyElement> = {
    h1: 'h1',
    h2: 'h2',
    h3: 'h3',
    h4: 'h4',
    h5: 'h5',
    h6: 'h6',
    body1: 'p',
    body2: 'p',
    caption: 'p',
  }

  const Component = as || (variant ? elementMap[variant] : 'p')

  return createElement(
    Component,
    {
      className: cn(typographyVariants({ variant, weight }), className),
      ...props,
    },
    children,
  )
}

export { Typography, type TypographyProps, typographyVariants }
