import { useId } from 'react'

import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'
import { Label } from './label'

interface TextareaProps<T extends FieldValues> extends React.ComponentProps<'textarea'> {
  label?: string
  description?: string
  error?: string
  containerClassName?: string
  control?: Control<T>
  name?: Path<T>
}

type TextareaBaseProps<T extends FieldValues> = Omit<TextareaProps<T>, 'control' | 'name'>

function TextareaBase<T extends FieldValues>({
  label,
  description,
  error,
  containerClassName,
  id,
  className,
  ...props
}: TextareaBaseProps<T>) {
  const generatedId = useId()
  const textareaId = id ?? generatedId

  return (
    <div data-slot="textarea-field" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={textareaId}>
          {label}
          {props.required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <textarea
        id={textareaId}
        data-slot="textarea"
        aria-invalid={!!error || undefined}
        aria-describedby={
          description ? `${textareaId}-description` : error ? `${textareaId}-error` : undefined
        }
        className={cn(
          'border-b-input bg-paper hover:bg-paper-soft selection:bg-primary selection:text-primary-foreground file:text-foreground placeholder:text-foreground/40 w-full min-w-0 rounded-none border-b-2 px-3 py-2 text-base transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          'focus-visible:border-b-primary focus-visible:bg-paper-soft focus-visible:ring-0 focus-visible:outline-none',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          className,
        )}
        {...props}
      />
      {description && !error && (
        <p id={`${textareaId}-description`} className="text-muted-foreground text-xs">
          {description}
        </p>
      )}
      {error && (
        <p id={`${textareaId}-error`} className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function Textarea<T extends FieldValues>({ control, name, ...props }: TextareaProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ error, helperText, ...field }) => (
          <TextareaBase
            {...props}
            {...field}
            error={helperText}
            aria-invalid={error || undefined}
          />
        )}
      />
    )
  }

  return <TextareaBase {...props} />
}

export { Textarea }
