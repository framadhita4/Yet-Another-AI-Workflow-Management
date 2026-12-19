import { Popover as PopoverPrimitive } from 'radix-ui'

import { cn } from '#/lib/utils'

import { Typography } from '../typography'
import Separator from './separator'

function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

function PopoverPortal({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Portal>) {
  return <PopoverPrimitive.Portal data-slot="popover-portal" {...props} />
}

interface PropoverHeaderProps extends React.ComponentProps<typeof Typography> {
  separator?: boolean
}

function PopoverHeader({ children, separator = true, className, ...props }: PropoverHeaderProps) {
  return (
    <>
      <Typography
        variant="body1"
        {...props}
        className={cn('text-foreground px-4 py-4 text-sm font-medium', className)}
      >
        {children}
      </Typography>
      {separator && <Separator orientation="horizontal" />}
    </>
  )
}

function PopoverSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      orientation="horizontal"
      className={cn('ml-4 w-[calc(100%-2rem)]', className)}
      {...props}
    />
  )
}

function PopoverContent({
  className,
  sideOffset = 4,
  align = 'start',
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPortal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        sideOffset={sideOffset}
        align={align}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event)
          event.preventDefault()
        }}
        className={cn(
          'bg-paper text-foreground z-50 w-(--radix-popover-trigger-width) min-w-48 rounded-none shadow-[0_2px_8px_rgba(0,0,0,0.2)]',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          className,
        )}
        {...props}
      />
    </PopoverPortal>
  )
}

export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverHeader,
  PopoverPortal,
  PopoverSeparator,
  PopoverTrigger,
}
