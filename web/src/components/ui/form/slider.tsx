import { useMemo } from 'react'

import { Slider as SliderPrimitive } from 'radix-ui'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'

interface SliderProps<T extends FieldValues> extends React.ComponentProps<
  typeof SliderPrimitive.Root
> {
  control?: Control<T>
  name?: Path<T>
}

type SliderBaseProps<T extends FieldValues> = Omit<SliderProps<T>, 'control' | 'name'>

function SliderBase<T extends FieldValues>({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: SliderBaseProps<T>) {
  const _values = useMemo(
    () => (Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max]),
    [value, defaultValue, min, max],
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn(
          'bg-muted relative grow overflow-hidden rounded-none data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5',
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className={cn(
            'bg-primary absolute data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full',
          )}
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className="border-primary ring-primary block size-4 shrink-0 rounded-none border bg-white transition-[color,box-shadow] hover:ring-2 focus-visible:ring-2 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

function Slider<T extends FieldValues>({ control, name, ...props }: SliderProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ value, onChange, ...field }) => (
          <SliderBase
            {...props}
            {...field}
            value={Array.isArray(value) ? value : [value]}
            onValueChange={(vals) => {
              // If the original value was a single number, pass back a single number
              // Otherwise pass back the array
              if (typeof value === 'number' || value === undefined) {
                onChange(vals[0])
              } else {
                onChange(vals)
              }
            }}
          />
        )}
      />
    )
  }

  return <SliderBase {...props} />
}

export { Slider }
