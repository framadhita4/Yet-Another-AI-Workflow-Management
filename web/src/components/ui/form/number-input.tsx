import { useId } from 'react'

import { MinusIcon, PlusIcon } from 'lucide-react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { cn } from '#/lib/utils'

import { Button } from '../button'
import ControlWrapper from './form-control-wrapper'

interface NumberInputProps<T extends FieldValues> extends Omit<
  React.ComponentProps<'input'>,
  'type' | 'onChange' | 'value'
> {
  label?: string
  description?: string
  error?: string
  containerClassName?: string
  value?: number
  onChange?: (value: number | undefined) => void
  min?: number
  max?: number
  step?: number
  showControls?: boolean
  control?: Control<T>
  name?: Path<T>
}

type NumberInputBaseProps<T extends FieldValues> = Omit<NumberInputProps<T>, 'control' | 'name'>

function NumberInputBase<T extends FieldValues>({
  label,
  description,
  error,
  containerClassName,
  className,
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  showControls = true,
  ...props
}: NumberInputBaseProps<T>) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    onChange?.(raw === '' ? undefined : Number(raw))
  }

  const clamp = (n: number) => {
    if (min !== undefined && n < min) return min
    if (max !== undefined && n > max) return max
    return n
  }

  const increment = () => onChange?.(clamp((value ?? 0) + step))
  const decrement = () => onChange?.(clamp((value ?? 0) - step))

  const canDecrement = min === undefined || (value ?? 0) > min
  const canIncrement = max === undefined || (value ?? 0) < max

  return (
    <div data-slot="number-input" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={inputId}>
          {label}
          {props.required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <div className="relative flex items-center">
        <Input
          type="number"
          id={inputId}
          value={value ?? ''}
          onChange={handleChange}
          min={min}
          max={max}
          step={step}
          aria-invalid={!!error || undefined}
          aria-describedby={
            description ? `${inputId}-description` : error ? `${inputId}-error` : undefined
          }
          className={cn(
            '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
            // showControls ? 'px-9' : 'px-3 py-2',
            className,
          )}
          {...props}
        />
        {showControls && (
          <div className="absolute! top-0 right-0 flex items-center">
            <Button
              onClick={decrement}
              disabled={!canDecrement || props.disabled}
              tabIndex={-1}
              variant="ghost"
              size="icon-xs"
              className="h-9.5 w-10"
              color="secondary"
            >
              <MinusIcon className="size-3" />
            </Button>
            <Button
              onClick={increment}
              disabled={!canIncrement || props.disabled}
              tabIndex={-1}
              variant="ghost"
              size="icon-xs"
              className="h-9.5 w-10"
              color="secondary"
            >
              <PlusIcon className="size-3" />
            </Button>
          </div>
        )}
      </div>
      {description && !error && (
        <p id={`${inputId}-description`} className="text-muted-foreground text-xs">
          {description}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function NumberInput<T extends FieldValues>({ control, name, ...props }: NumberInputProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ error, helperText, value, onChange, ...field }) => {
          const numericValue =
            typeof value === 'number'
              ? value
              : value === '' || value === undefined || value === null
                ? undefined
                : Number(value)

          return (
            <NumberInputBase
              {...props}
              {...field}
              value={Number.isNaN(numericValue) ? undefined : numericValue}
              onChange={(next) => onChange(next)}
              error={helperText}
              aria-invalid={error || undefined}
            />
          )
        }}
      />
    )
  }

  return <NumberInputBase {...props} />
}

export { NumberInput }
export type { NumberInputProps }
