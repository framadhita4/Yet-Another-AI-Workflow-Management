import { Switch as SwitchPrimitive } from 'radix-ui'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'

interface SwitchProps<T extends FieldValues> extends React.ComponentProps<
  typeof SwitchPrimitive.Root
> {
  size?: 'sm' | 'default'
  control?: Control<T>
  name?: Path<T>
}

type SwitchBaseProps<T extends FieldValues> = Omit<SwitchProps<T>, 'control' | 'name'>

function SwitchBase<T extends FieldValues>({
  className,
  size = 'default',
  ...props
}: SwitchBaseProps<T>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch focus-visible:border-primary focus-visible:ring-primary data-[state=checked]:bg-primary data-[state=unchecked]:bg-input dark:data-[state=unchecked]:bg-input/80 inline-flex shrink-0 cursor-pointer items-center rounded-none border border-transparent transition-all outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[1.15rem] data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'bg-background dark:data-[state=checked]:bg-primary-foreground dark:data-[state=unchecked]:bg-foreground pointer-events-none block rounded-none ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

function Switch<T extends FieldValues>({ control, name, ...props }: SwitchProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ value, onChange, ...field }) => (
          <SwitchBase
            {...props}
            {...field}
            checked={!!value}
            onCheckedChange={(checked) => onChange(checked)}
          />
        )}
      />
    )
  }

  return <SwitchBase {...props} />
}

export { Switch }
