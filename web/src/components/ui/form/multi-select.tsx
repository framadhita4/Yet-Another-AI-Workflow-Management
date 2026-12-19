import { useId, useState } from 'react'

import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { cn } from '#/lib/utils'

import { Popover, PopoverContent, PopoverTrigger } from '../layout/popover'
import ControlWrapper from './form-control-wrapper'

interface MultiSelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface MultiSelectProps<T extends FieldValues> {
  options: Array<MultiSelectOption>
  value?: Array<string>
  onChange?: (value: Array<string>) => void
  onBlur?: () => void
  placeholder?: string
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
  maxSelected?: number
  className?: string
  containerClassName?: string
  control?: Control<T>
  name?: Path<T>
}

type MultiSelectBaseProps<T extends FieldValues> = Omit<MultiSelectProps<T>, 'control' | 'name'>

function MultiSelectBase<T extends FieldValues>({
  options,
  value = [],
  onChange,
  onBlur,
  placeholder = 'Select options…',
  label,
  description,
  error,
  disabled,
  required,
  maxSelected,
  className,
  containerClassName,
}: MultiSelectBaseProps<T>) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const id = useId()

  const selected = options.filter((o) => value.includes(o.value))

  const filtered = options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))

  const toggle = (optValue: string) => {
    if (value.includes(optValue)) {
      onChange?.(value.filter((v) => v !== optValue))
    } else {
      if (maxSelected !== undefined && value.length >= maxSelected) return
      onChange?.([...value, optValue])
    }
  }

  const remove = (optValue: string, e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(value.filter((v) => v !== optValue))
  }

  const reachedMax = maxSelected !== undefined && value.length >= maxSelected

  return (
    <div data-slot="multi-select" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={id}>
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <Popover
        open={open}
        onOpenChange={
          disabled
            ? undefined
            : (nextOpen) => {
                setOpen(nextOpen)
                if (!nextOpen) onBlur?.()
              }
        }
      >
        <PopoverTrigger asChild>
          <div
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-invalid={!!error || undefined}
            data-disabled={disabled || undefined}
            className={cn(
              'border-b-input bg-paper hover:bg-paper-soft flex min-h-10 w-full cursor-pointer flex-wrap items-center gap-1 rounded-none border-b-2 px-2.5 py-1.5 text-sm',
              'transition-[color,box-shadow] outline-none',
              open && 'border-b-primary bg-paper-soft',
              'hover:bg-paper-soft',
              'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
              'data-disabled:pointer-events-none data-disabled:opacity-50',
              'dark:bg-input/30',
              className,
            )}
          >
            {selected.map((opt) => (
              <span
                key={opt.value}
                className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-none px-2 py-0.5 text-xs font-medium"
              >
                {opt.label}
                <button
                  type="button"
                  onClick={(e) => remove(opt.value, e)}
                  className="text-muted-foreground hover:text-foreground rounded-none transition-colors"
                >
                  <XIcon className="size-3" />
                  <span className="sr-only">Remove {opt.label}</span>
                </button>
              </span>
            ))}
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={selected.length === 0 ? placeholder : 'Search…'}
              onFocus={() => {
                if (!disabled) setOpen(true)
              }}
              onClick={(e) => {
                e.stopPropagation()
              }}
              disabled={disabled}
              className={cn(
                'placeholder:text-muted-foreground h-7 w-auto min-w-24 flex-1 border-none bg-transparent px-0 py-0 text-sm outline-none focus:bg-transparent!',
              )}
            />
            <ChevronDownIcon
              className={cn(
                'text-muted-foreground ml-auto size-4 shrink-0 transition-transform duration-200',
                open && 'rotate-180',
              )}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent>
          <div role="listbox" aria-multiselectable="true" className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="text-muted-foreground py-6 text-center text-sm">
                No options found.
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = value.includes(opt.value)
                const isDisabled = opt.disabled || (!isSelected && reachedMax)
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => !isDisabled && toggle(opt.value)}
                    className={cn(
                      'relative flex cursor-default items-center rounded-none px-6 py-2 text-sm outline-none select-none',
                      'transition-colors',
                      !isDisabled && 'hover:bg-accent hover:text-foreground',
                      isSelected && 'font-medium',
                      isDisabled && 'pointer-events-none opacity-50',
                      'border-foreground/20 border-b',
                    )}
                  >
                    {opt.label}
                    {isSelected && <CheckIcon className="text-primary ml-auto size-4" />}
                  </div>
                )
              })
            )}
          </div>
          {maxSelected !== undefined && (
            <div className="text-muted-foreground border-t px-3 py-2 text-xs">
              {value.length} / {maxSelected} selected
            </div>
          )}
        </PopoverContent>
      </Popover>
      {description && !error && <p className="text-muted-foreground text-xs">{description}</p>}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

function MultiSelect<T extends FieldValues>({ control, name, ...props }: MultiSelectProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ helperText, value, onChange, onBlur }) => (
          <MultiSelectBase
            {...props}
            value={Array.isArray(value) ? (value as Array<string>) : []}
            onChange={(next) => onChange(next)}
            onBlur={() => onBlur()}
            error={helperText}
          />
        )}
      />
    )
  }

  return <MultiSelectBase {...props} />
}

export { MultiSelect }
export type { MultiSelectOption, MultiSelectProps }
