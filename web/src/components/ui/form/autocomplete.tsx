import { useEffect, useId, useState } from 'react'

import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { Label } from '#/components/ui/form/label'
import { cn } from '#/lib/utils'

import { Button } from '../button'
import { Popover, PopoverContent, PopoverTrigger } from '../layout/popover'
import ControlWrapper from './form-control-wrapper'

interface AutoCompleteOption {
  value: string
  label: string
  disabled?: boolean
  tags?: Array<string>
}

interface AutoCompleteProps<T extends FieldValues> {
  options: Array<AutoCompleteOption>
  value?: string | Array<string>
  onChange?: (value: any) => void
  onBlur?: () => void
  placeholder?: string
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
  multiple?: boolean
  maxSelected?: number
  className?: string
  containerClassName?: string
  control?: Control<T>
  name?: Path<T>
}

type AutoCompleteBaseProps<T extends FieldValues> = Omit<AutoCompleteProps<T>, 'control' | 'name'>

function AutoCompleteBase<T extends FieldValues>({
  options,
  value,
  onChange,
  onBlur,
  placeholder = 'Search…',
  label,
  description,
  error,
  disabled,
  required,
  multiple = false,
  maxSelected,
  className,
  containerClassName,
}: AutoCompleteBaseProps<T>) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const id = useId()

  const safeValue = multiple
    ? Array.isArray(value)
      ? value
      : value
        ? [value]
        : []
    : Array.isArray(value)
      ? value[0] || ''
      : value || ''

  const selectedOptions = multiple
    ? options.filter((o) => (safeValue as Array<string>).includes(o.value))
    : options.filter((o) => o.value === safeValue)

  const selectedLabel = !multiple && selectedOptions.length > 0 ? selectedOptions[0].label : ''

  useEffect(() => {
    if (!open && !multiple) {
      setSearch(selectedLabel)
    }
  }, [open, multiple, selectedLabel])

  const filtered = options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))

  const toggle = (optValue: string) => {
    if (multiple) {
      const arrValue = safeValue as Array<string>
      if (arrValue.includes(optValue)) {
        onChange?.(arrValue.filter((v) => v !== optValue))
      } else {
        if (maxSelected !== undefined && arrValue.length >= maxSelected) return
        onChange?.([...arrValue, optValue])
      }
    } else {
      onChange?.(optValue)
      setOpen(false)
    }
  }

  const remove = (optValue: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (multiple) {
      const arrValue = safeValue as Array<string>
      onChange?.(arrValue.filter((v) => v !== optValue))
      setSearch('')
    } else {
      onChange?.('')
      setSearch('')
    }
  }

  const reachedMax =
    multiple && maxSelected !== undefined && (safeValue as Array<string>).length >= maxSelected

  return (
    <div data-slot="autocomplete" className={cn('flex flex-col gap-1.5', containerClassName)}>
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
                if (!nextOpen) {
                  onBlur?.()
                  if (!multiple) setSearch(selectedLabel)
                  else setSearch('')
                } else {
                  if (!multiple) setSearch('')
                }
              }
        }
      >
        <PopoverTrigger className="relative flex items-center">
          <div
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-invalid={!!error || undefined}
            data-disabled={disabled || undefined}
            className={cn(
              'border-b-input bg-paper hover:bg-paper-soft selection:bg-primary selection:text-primary-foreground relative flex min-h-10 w-full min-w-0 cursor-text flex-wrap items-center gap-2 rounded-none border-b-2 px-3 py-2 text-base transition-[color,box-shadow] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
              'focus-within:border-b-primary focus-within:bg-paper-soft focus-within:ring-0 focus-within:outline-none',
              open && 'border-b-primary bg-paper-soft ring-0',
              'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
              className,
            )}
            onClick={() => {
              if (!disabled && !open) setOpen(true)
            }}
          >
            {multiple &&
              selectedOptions.map((opt) => (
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
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                if (!open) setOpen(true)
              }}
              placeholder={multiple && selectedOptions.length > 0 ? '' : placeholder}
              onFocus={() => {
                if (!disabled && !open) setOpen(true)
              }}
              onClick={(e) => {
                e.stopPropagation()
              }}
              disabled={disabled}
              className="placeholder:text-foreground w-auto min-w-24 flex-1 border-none bg-transparent p-0 text-base outline-none focus:ring-0 md:text-sm"
            />
          </div>
          <div className="absolute! top-0 right-0 flex items-center">
            {!multiple && safeValue && !disabled ? (
              // <Button
              //   tabIndex={-1}
              //   variant="ghost"
              //   size="icon-xs"
              //   className="absolute! top-0 right-0 flex h-9.5 w-10 items-center"
              //   color="secondary"
              //   onClick={(e) => remove(safeValue as string, e)}
              // >
              //   <XIcon className="size-3 shrink-0" />
              // </Button>
              <Button
                tabIndex={-1}
                variant="ghost"
                size="icon-xs"
                className="h-9.5 w-10"
                color="secondary"
                onClick={(e) => remove(safeValue as string, e)}
              >
                <XIcon className="size-3" />
              </Button>
            ) : (
              <Button
                tabIndex={-1}
                variant="ghost"
                size="icon-xs"
                className="h-9.5 w-10"
                color="secondary"
                onClick={() => setOpen(false)}
              >
                <ChevronDownIcon className="size-3" />
              </Button>
            )}
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) p-1"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div
            role="listbox"
            aria-multiselectable={multiple}
            className="max-h-(--radix-select-content-available-height,240px) overflow-y-auto"
          >
            {filtered.length === 0 ? (
              <div className="text-muted-foreground py-6 text-center text-sm">
                No options found.
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = multiple
                  ? (safeValue as Array<string>).includes(opt.value)
                  : safeValue === opt.value
                const isDisabled = opt.disabled || (!isSelected && reachedMax)
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => !isDisabled && toggle(opt.value)}
                    className={cn(
                      "focus:bg-paper-soft focus:text-foreground [&_svg:not([class*='text-'])]:text-muted-foreground hover:bg-paper-soft relative flex w-full cursor-default items-center gap-2 rounded-none py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                      isSelected && 'font-medium',
                      isDisabled && 'pointer-events-none opacity-50',
                    )}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="line-clamp-1">{opt.label}</span>
                      {opt.tags && opt.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {opt.tags.map((tag) => (
                            <span
                              key={tag}
                              className="bg-muted text-muted-foreground inline-flex rounded-none px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <span className="absolute right-2 flex size-3.5 items-center justify-center">
                        <CheckIcon className="text-primary size-4" />
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
          {multiple && maxSelected !== undefined && (
            <div className="text-muted-foreground border-t px-3 py-2 text-xs">
              {(safeValue as Array<string>).length} / {maxSelected} selected
            </div>
          )}
        </PopoverContent>
      </Popover>
      {description && !error && <p className="text-muted-foreground text-xs">{description}</p>}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

function AutoComplete<T extends FieldValues>({ control, name, ...props }: AutoCompleteProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ helperText, value, onChange, onBlur }) => (
          <AutoCompleteBase
            {...props}
            value={value}
            onChange={(next) => onChange(next)}
            onBlur={() => onBlur()}
            error={helperText}
          />
        )}
      />
    )
  }

  return <AutoCompleteBase {...props} />
}

export { AutoComplete }
export type { AutoCompleteOption, AutoCompleteProps }
