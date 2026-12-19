import type { DragEvent } from 'react'
import { useId, useRef, useState } from 'react'

import { FileIcon, UploadCloudIcon, XIcon } from 'lucide-react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1_048_576).toFixed(1)} MB`
}

interface FileDropzoneProps<T extends FieldValues> {
  label?: string
  description?: string
  error?: string
  control?: Control<T>
  name?: Path<T>
  accept?: string
  multiple?: boolean
  maxSize?: number
  disabled?: boolean
  required?: boolean
  value?: Array<File>
  onChange?: (files: Array<File>) => void
  className?: string
  containerClassName?: string
}

function FileDropzoneBase<T extends FieldValues>({
  label,
  description,
  error,
  accept,
  multiple = false,
  maxSize,
  disabled,
  required,
  value = [],
  onChange,
  className,
  containerClassName,
}: FileDropzoneProps<T>) {
  const [isDragging, setIsDragging] = useState(false)
  const [sizeError, setSizeError] = useState<string | undefined>()
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()

  const processFiles = (incoming: FileList | null) => {
    if (!incoming) return
    const files = Array.from(incoming)
    if (maxSize) {
      const oversized = files.find((f) => f.size > maxSize)
      if (oversized) {
        setSizeError(`"${oversized.name}" exceeds the maximum size of ${formatBytes(maxSize)}.`)
        return
      }
    }
    setSizeError(undefined)
    onChange?.(multiple ? [...value, ...files] : [files[0]])
  }

  const removeFile = (index: number) => {
    onChange?.(value.filter((_, i) => i !== index))
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return
    processFiles(e.dataTransfer.files)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!disabled) setIsDragging(true)
  }

  const displayError = error ?? sizeError

  return (
    <div data-slot="file-dropzone" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={id}>
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-invalid={!!displayError || undefined}
        className={cn(
          'border-input flex cursor-pointer flex-col items-center justify-center gap-3 rounded-none border-2 border-dashed px-6 py-10 text-center',
          'transition-all duration-150',
          'hover:border-primary/60 hover:bg-accent/20',
          isDragging && 'border-primary bg-accent/30',
          disabled && 'pointer-events-none opacity-50',
          'aria-invalid:border-destructive/60',
          className,
        )}
      >
        <UploadCloudIcon
          className={cn(
            'text-muted-foreground size-8 transition-colors',
            isDragging && 'text-primary',
          )}
        />
        <div className="space-y-1">
          <p className="text-sm font-medium">
            Drop files here or{' '}
            <span className="text-primary underline-offset-2 hover:underline">browse</span>
          </p>
          {description && <p className="text-muted-foreground text-xs">{description}</p>}
          <p className="text-muted-foreground text-xs">
            {accept ? `Accepted: ${accept}` : 'All file types accepted'}
            {maxSize && ` · Max ${formatBytes(maxSize)}`}
          </p>
        </div>
        <Input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only w-fit"
          onChange={(e) => processFiles(e.target.files)}
          onClick={(e) => {
            ;(e.target as HTMLInputElement).value = ''
          }}
        />
      </div>
      {value.length > 0 && (
        <ul className="mt-1 flex flex-col gap-1.5">
          {value.map((file, i) => (
            <li
              key={`${file.name}-${i}`}
              className="border-border bg-muted/30 flex items-center gap-3 rounded-none border px-3 py-2"
            >
              <FileIcon className="text-muted-foreground size-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-muted-foreground text-xs">{formatBytes(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeFile(i)
                }}
                className="text-muted-foreground hover:text-destructive shrink-0 transition-colors"
              >
                <XIcon className="size-4" />
                <span className="sr-only">Remove {file.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {displayError && <p className="text-destructive text-xs">{displayError}</p>}
    </div>
  )
}

function FileDropzone<T extends FieldValues>({ control, name, ...props }: FileDropzoneProps<T>) {
  return name ? (
    <ControlWrapper
      name={name as Path<T>}
      control={control}
      render={({ error, helperText, ...field }) => (
        <FileDropzoneBase {...props} {...field} error={helperText} />
      )}
    />
  ) : (
    <FileDropzoneBase {...props} />
  )
}

export { FileDropzone, formatBytes }
export type { FileDropzoneProps }
