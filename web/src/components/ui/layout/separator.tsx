import { cva } from 'class-variance-authority'
import { Separator as SeparatorPrimitive } from 'radix-ui'

import { cn } from '#/lib/utils'

const separatorVariants = cva('border border-0 border-solid border-foreground/20', {
  variants: {
    orientation: {
      horizontal: 'w-full border-b',
      vertical: 'h-full border-r',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
})

const Separator = ({
  className,
  orientation,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Separator>) => {
  return (
    <SeparatorPrimitive.Separator
      data-slot="separator"
      className={cn(separatorVariants({ orientation }), className)}
      {...props}
    />
  )
}

export default Separator
