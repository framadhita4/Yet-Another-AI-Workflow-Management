import { forwardRef } from 'react'

import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'

type InputAdornmentProps = {
  startAdornment?: React.ReactNode
  endAdornment?: React.ReactNode
}

interface InputProps<T extends FieldValues = FieldValues>
  extends React.ComponentProps<'input'>, InputAdornmentProps {
  control?: Control<T>
  name?: Path<T>
}

const inputFieldClassName = cn(
  'selection:bg-primary selection:text-primary-foreground file:text-foreground placeholder:text-foreground/40 h-10 w-full min-w-0 rounded-none px-3 py-2 text-base transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
  'focus-visible:ring-0 focus-visible:outline-none',
)

const inputSurfaceClassName = cn(
  'border-b-input bg-paper hover:bg-paper-soft border-b-2',
  'focus-visible:border-b-primary focus-visible:bg-paper-soft',
  'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
)

const inputAdornedSurfaceClassName = cn(
  inputSurfaceClassName,
  'focus-within:border-b-primary focus-within:bg-paper-soft focus-within:ring-0 focus-within:outline-none',
  'has-[:disabled]:pointer-events-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
  'has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-destructive/20 dark:has-[input[aria-invalid=true]]:ring-destructive/40',
)

const InputBase = forwardRef<HTMLInputElement, React.ComponentProps<'input'> & InputAdornmentProps>(
  function ({ className, type, startAdornment, endAdornment, ...props }, ref) {
    const hasAdornment = Boolean(startAdornment ?? endAdornment)

    if (!hasAdornment) {
      return (
        <input
          ref={ref}
          type={type}
          data-slot="input"
          className={cn(inputFieldClassName, inputSurfaceClassName, className)}
          {...props}
        />
      )
    }

    return (
      <div
        data-slot="input"
        className={cn(
          'flex h-10 w-full min-w-0 items-center gap-2 rounded-none transition-[color,box-shadow]',
          inputAdornedSurfaceClassName,
          className,
        )}
      >
        {startAdornment ? (
          <span
            data-slot="input-start-adornment"
            className="text-muted-foreground flex shrink-0 items-center pl-3"
          >
            {startAdornment}
          </span>
        ) : null}
        <input
          ref={ref}
          type={type}
          data-slot="input-field"
          className={cn(
            inputFieldClassName,
            'h-full min-h-0 border-0 bg-transparent px-0 py-2 shadow-none',
            startAdornment ? 'pl-0' : 'pl-3',
            endAdornment ? 'pr-0' : 'pr-3',
          )}
          {...props}
        />
        {endAdornment ? (
          <span
            data-slot="input-end-adornment"
            className="text-muted-foreground flex shrink-0 items-center pr-3"
          >
            {endAdornment}
          </span>
        ) : null}
      </div>
    )
  },
)

function Input<T extends FieldValues>({
  control,
  name,
  startAdornment,
  endAdornment,
  ...props
}: InputProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ value, onChange, onBlur, ...field }) => (
          <InputBase
            {...props}
            {...field}
            startAdornment={startAdornment}
            endAdornment={endAdornment}
            value={value ?? ''}
            onChange={(e) => {
              onChange(e.target.value)
              props.onChange?.(e)
            }}
            onBlur={(e) => {
              onBlur()
              props.onBlur?.(e)
            }}
          />
        )}
      />
    )
  }

  return <InputBase startAdornment={startAdornment} endAdornment={endAdornment} {...props} />
}

export { Input, InputBase }
export type { InputAdornmentProps, InputProps }
