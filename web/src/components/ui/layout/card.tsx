import { Children, createElement, isValidElement } from 'react'

import { cn } from '#/lib/utils'

import { Button } from '../button'
import { Typography } from '../typography'

type CardProps<T extends React.ElementType = 'div'> = {
  component?: T
  className?: string
} & Omit<React.ComponentPropsWithoutRef<T>, 'component' | 'className'>

function Card<T extends React.ElementType = 'div'>({
  className,
  component,
  ...props
}: CardProps<T>) {
  const Component = component ?? 'div'

  return createElement(Component, {
    'data-slot': 'card',
    className: cn(
      'rounded-none border border-(--border) bg-background text-(--sea-ink)',
      className,
    ),
    ...(props as unknown as Record<string, unknown>),
  })
}

interface CardHeaderProps extends React.ComponentProps<'div'> {
  outline?: boolean
}

function CardHeader({ className, outline, ...props }: CardHeaderProps) {
  const { children, ...restProps } = props

  const childElements = Children.toArray(children)
  const headerAction = childElements.find(
    (child) => isValidElement(child) && child.type === CardHeaderAction,
  )
  const headerChildren = childElements.filter((child) => child !== headerAction)

  return (
    <div
      data-slot="card-header"
      className={cn('relative p-4', outline && 'border-b border-(--border)', className)}
      {...restProps}
    >
      {headerChildren}
      {headerAction ? headerAction : null}
    </div>
  )
}

interface CardHeaderActionProps extends React.ComponentProps<typeof Button> {
  className?: string
}

function CardHeaderAction({ className, ...props }: CardHeaderActionProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      color="secondary"
      data-slot="card-header-action"
      className={cn('absolute! top-0 right-0 bottom-0 aspect-square size-auto', className)}
      {...props}
    >
      {props.children}
    </Button>
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<'h3'>) {
  return (
    <Typography
      data-slot="card-title"
      variant="body1"
      className={cn('leading-none font-semibold tracking-tight', className)}
      {...props}
      children={props.children}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<typeof Typography>) {
  return (
    <Typography
      data-slot="card-description"
      variant="caption"
      className={cn('mt-2', className)}
      {...props}
      children={props.children}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('p-4 pt-0', className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'flex items-center border-t border-(--border) [&_button]:border-t-0',
        className,
      )}
      {...props}
    />
  )
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardHeaderAction, CardTitle }
