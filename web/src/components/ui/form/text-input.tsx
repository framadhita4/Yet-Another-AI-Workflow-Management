import { useId } from 'react'

import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'
import type { InputAdornmentProps } from './input'
import { Input } from './input'
import { Label } from './label'

interface TextFieldProps<T extends FieldValues>
  extends React.ComponentProps<'input'>, InputAdornmentProps {
  label?: string
  description?: string
  error?: string
  containerClassName?: string
  control?: Control<T>
  name?: Path<T>
}

type TextFieldBaseProps<T extends FieldValues> = Omit<TextFieldProps<T>, 'control' | 'name'>

function TextFieldBase<T extends FieldValues>({
  label,
  description,
  error,
  containerClassName,
  className,
  id,
  ...props
}: TextFieldBaseProps<T>) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div data-slot="text-field" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={inputId}>
          {label}
          {props.required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <Input
        id={inputId}
        aria-invalid={!!error || undefined}
        aria-describedby={
          description ? `${inputId}-description` : error ? `${inputId}-error` : undefined
        }
        className={className}
        {...props}
      />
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

function TextField<T extends FieldValues>({ control, name, ...props }: TextFieldProps<T>) {
  if (control && name) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ error, helperText, ...field }) => (
          <TextFieldBase
            {...props}
            {...field}
            error={helperText}
            aria-invalid={error || undefined}
          />
        )}
      />
    )
  }

  return <TextFieldBase {...props} />
}

export { TextField }
export type { TextFieldProps }
