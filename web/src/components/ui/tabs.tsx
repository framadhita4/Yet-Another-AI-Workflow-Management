import { Tabs as TabsPrimitive } from 'radix-ui'

import { cn } from '#/lib/utils'

import { Button, buttonVariants } from './button'

function Tabs({ ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" {...props} />
}

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('inline-flex items-center border-b border-(--border)', className)}
      {...props}
    />
  )
}

interface TabsTriggerProps extends React.ComponentProps<typeof TabsPrimitive.Trigger> {
  children: React.ReactNode
  slotProps?: {
    button?: React.ComponentProps<typeof Button>
  }
}
function TabsTrigger({ className, children, slotProps, ...props }: TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        buttonVariants({ variant: 'ghost' }),
        'h-10 border-b border-(--border) bg-transparent px-4 py-0',
        'text-(--sea-ink-soft) transition-colors',
        'data-[state=active]:border-primary data-[state=active]:border-b-2 data-[state=active]:text-(--sea-ink)',
        className,
      )}
      {...props}
      asChild
    >
      <Button {...(slotProps?.button ?? {})}>{children}</Button>
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('focus-visible:outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
