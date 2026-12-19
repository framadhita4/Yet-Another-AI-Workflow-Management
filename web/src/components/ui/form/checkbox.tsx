import { CheckIcon } from 'lucide-react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'

interface CheckboxProps<T extends FieldValues> extends React.ComponentProps<
  typeof CheckboxPrimitive.Root
> {
  control?: Control<T>
  name?: Path<T>
}

type CheckboxBaseProps<T extends FieldValues> = Omit<CheckboxProps<T>, 'control' | 'name'>

function CheckboxBase<T extends FieldValues>({ className, ...props }: CheckboxBaseProps<T>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer border-input size-4 shrink-0 rounded-none border shadow-none transition-[color,box-shadow] outline-none',
        'focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-offset-0',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
        'hover:cursor-pointer',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

function Checkbox<T extends FieldValues>({ control, name, ...props }: CheckboxProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ value, onChange, ...field }) => (
          <CheckboxBase
            {...props}
            {...field}
            checked={!!value}
            onCheckedChange={(checked) => onChange(checked)}
          />
        )}
      />
    )
  }

  return <CheckboxBase {...props} />
}

export { Checkbox }
