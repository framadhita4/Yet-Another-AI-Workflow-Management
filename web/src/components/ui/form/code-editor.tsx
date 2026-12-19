import { useId, useSyncExternalStore } from 'react'

import Editor from '@monaco-editor/react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import { cn } from '#/lib/utils'

import ControlWrapper from './form-control-wrapper'
import { Label } from './label'

type CodeEditorLanguage = 'python' | 'javascript' | 'typescript' | 'json'

function subscribeToRootClass(callback: () => void) {
  const el = document.documentElement
  const obs = new MutationObserver(callback)
  obs.observe(el, { attributes: true, attributeFilter: ['class'] })
  return () => obs.disconnect()
}

function useDocumentIsDark() {
  return useSyncExternalStore(
    subscribeToRootClass,
    () => document.documentElement.classList.contains('dark'),
    () => false,
  )
}

function monacoLanguage(language: CodeEditorLanguage | undefined): string {
  return language ?? 'plaintext'
}

interface CodeEditorProps<T extends FieldValues> {
  language?: CodeEditorLanguage
  label?: string
  description?: string
  error?: string
  containerClassName?: string
  className?: string
  height?: string
  control?: Control<T>
  name?: Path<T>
  value?: string
  onChange?: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  id?: string
  required?: boolean
}

type CodeEditorBaseProps<T extends FieldValues> = Omit<CodeEditorProps<T>, 'control' | 'name'>

function CodeEditorBase<T extends FieldValues>({
  language,
  label,
  description,
  error,
  containerClassName,
  className,
  height = '200px',
  id,
  value = '',
  onChange,
  onBlur,
  disabled,
  required,
}: CodeEditorBaseProps<T>) {
  const generatedId = useId()
  const editorId = id ?? generatedId
  const isDark = useDocumentIsDark()

  return (
    <div data-slot="code-editor" className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <Label htmlFor={editorId}>
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
      )}
      <div
        id={editorId}
        className={cn(
          'border-b-input bg-paper hover:bg-paper-soft w-full min-w-0 overflow-hidden rounded-none border-b-2 transition-[color,box-shadow]',
          'focus-within:border-b-primary focus-within:bg-paper-soft focus-within:ring-0 focus-within:outline-none',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          disabled && 'pointer-events-none cursor-not-allowed opacity-50',
          className,
        )}
        aria-invalid={!!error || undefined}
        aria-describedby={
          description ? `${editorId}-description` : error ? `${editorId}-error` : undefined
        }
      >
        <Editor
          height={height}
          language={monacoLanguage(language)}
          theme={isDark ? 'vs-dark' : 'vs'}
          value={value}
          onChange={(v) => onChange?.(v ?? '')}
          onMount={(editor) => {
            const sub = editor.onDidBlurEditorWidget(() => onBlur?.())
            editor.onDidDispose(() => sub.dispose())
          }}
          options={{
            readOnly: !!disabled,
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'var(--font-mono), ui-monospace, monospace',
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            automaticLayout: true,
            padding: { top: 8, bottom: 8 },
            tabSize: 2,
            lineNumbersMinChars: 3,
          }}
        />
      </div>
      {description && !error && (
        <p id={`${editorId}-description`} className="text-muted-foreground text-xs">
          {description}
        </p>
      )}
      {error && (
        <p id={`${editorId}-error`} className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function CodeEditor<T extends FieldValues>({ control, name, ...props }: CodeEditorProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ helperText, value, onChange, onBlur }) => (
          <CodeEditorBase
            {...props}
            value={value == null ? '' : String(value)}
            onChange={onChange}
            onBlur={onBlur}
            error={helperText}
          />
        )}
      />
    )
  }

  return <CodeEditorBase {...props} />
}

export { CodeEditor }
export type { CodeEditorLanguage, CodeEditorProps }
