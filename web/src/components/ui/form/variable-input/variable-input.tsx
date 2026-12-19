import type { ClipboardEvent, KeyboardEvent } from 'react'
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { BracketsIcon } from 'lucide-react'
import type { FieldValues } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/form/label'
import { cn } from '#/lib/utils'

import Separator from '../../layout/separator'
import ControlWrapper from '../form-control-wrapper'
import { GLOBAL_VARIABLES } from './-utils/constants'
import {
  createBadgeNode,
  focusEditor,
  getSelectionOffset,
  isVariableElement,
  renderValueToDOM,
  restoreSelection,
  serializeEditorContent,
} from './-utils/editor-dom'
import { filterVariablesByQuery } from './-utils/filter-variables'
import type { MentionMatch } from './-utils/mention'
import { getActiveMention } from './-utils/mention'
import type { VariableInputProps, VariableOption } from './-utils/types'
import { VariablePickerBase } from './variable-picker'

function VariableInputBase<T extends FieldValues>({
  value = '',
  onChange = () => {},
  variables,
  placeholder = 'Type @ to insert a variable...',
  disabled = false,
  className,
  label,
  description,
  error,
  insertButtonLabel = 'Insert variable',
  hideInsertButton = false,
  customToolbar,
  rows = 1,
}: Omit<VariableInputProps<T>, 'control' | 'name'>) {
  const editorRef = useRef<HTMLDivElement>(null)
  const selectionOffsetRef = useRef<number | null>(null)
  const mentionRef = useRef<MentionMatch | null>(null)
  const lastEmittedValueRef = useRef<string | undefined>(undefined)
  const selectedBadgeRef = useRef<HTMLElement | null>(null)

  const id = useId()
  const extendedVariables = useMemo(() => [...GLOBAL_VARIABLES, ...variables], [variables])

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')

  const filteredVariables = useMemo(
    () => filterVariablesByQuery(extendedVariables, pickerQuery),
    [pickerQuery, extendedVariables],
  )

  useLayoutEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (value === lastEmittedValueRef.current) return

    const hadFocus = document.activeElement === editor
    lastEmittedValueRef.current = value
    const variablesById = new Map(extendedVariables.map((v) => [v.id, v]))
    renderValueToDOM(editor, value, variablesById)

    if (hadFocus) {
      editor.focus()
      restoreSelection(editor, selectionOffsetRef.current)
    }
  }, [value, extendedVariables])

  const clearSelectedBadge = useCallback(() => {
    if (selectedBadgeRef.current) {
      selectedBadgeRef.current.removeAttribute('data-selected')
      selectedBadgeRef.current = null
    }
  }, [])

  const ensureEditorSelection = useCallback(() => {
    const editor = editorRef.current
    const selection = window.getSelection()
    if (!editor || !selection) return

    if (selection.rangeCount > 0 && editor.contains(selection.anchorNode)) return

    const range = document.createRange()
    range.selectNodeContents(editor)
    range.collapse(false)
    selection.removeAllRanges()
    selection.addRange(range)
  }, [])

  const syncMentionState = useCallback(() => {
    const editor = editorRef.current

    if (!editor) return

    const mention = getActiveMention(editor)
    mentionRef.current = mention

    if (mention) {
      setPickerQuery(mention.query)
      setPickerOpen(true)
      return
    }

    if (!pickerOpen) return

    setPickerOpen(false)
    setPickerQuery('')
  }, [pickerOpen])

  const insertVariable = useCallback(
    (variable: VariableOption) => {
      const editor = editorRef.current
      const selection = window.getSelection()

      if (!editor || !selection) return

      focusEditor(editor)

      let range: Range

      if (selection.rangeCount > 0 && editor.contains(selection.anchorNode)) {
        range = selection.getRangeAt(0).cloneRange()
      } else {
        range = document.createRange()
        range.selectNodeContents(editor)
        range.collapse(false)
      }

      const activeMention = mentionRef.current

      if (activeMention && editor.contains(activeMention.textNode)) {
        range.setStart(activeMention.textNode, activeMention.startOffset)
        range.setEnd(activeMention.textNode, activeMention.endOffset)
      }

      range.deleteContents()

      // Insert the badge at the current cursor position
      const badgeNode = createBadgeNode(variable)
      range.insertNode(badgeNode)

      // Ensure a text node exists after the badge so the cursor can sit there
      // and the user can continue typing. If inserting from a @mention, add a
      // leading space before any existing text; otherwise just an empty node.
      if (!(badgeNode.nextSibling instanceof Text)) {
        badgeNode.parentNode?.insertBefore(
          document.createTextNode(activeMention ? ' ' : ''),
          badgeNode.nextSibling,
        )
      } else if (activeMention) {
        badgeNode.nextSibling.insertData(0, ' ')
      }

      // Place cursor right after the badge (before the trailing text node)
      const newRange = document.createRange()
      newRange.setStartAfter(badgeNode)
      newRange.collapse(true)
      selection.removeAllRanges()
      selection.addRange(newRange)

      selectionOffsetRef.current = getSelectionOffset(editor)
      mentionRef.current = null
      setPickerOpen(false)
      setPickerQuery('')

      const serialized = serializeEditorContent(editor)
      lastEmittedValueRef.current = serialized
      onChange(serialized)
    },
    [onChange],
  )

  const removePreviousVariable = useCallback(() => {
    const editor = editorRef.current
    const selection = window.getSelection()

    if (!editor || !selection || !selection.isCollapsed || selection.rangeCount === 0) {
      return false
    }

    const range = selection.getRangeAt(0)
    let previousNode: Node | null = null

    if (range.startContainer instanceof Text) {
      if (range.startOffset !== 0) {
        return false
      }

      previousNode = range.startContainer.previousSibling
    } else if (range.startContainer instanceof HTMLElement) {
      previousNode = range.startContainer.childNodes[range.startOffset - 1] ?? null
    }

    if (previousNode instanceof Text && previousNode.textContent === ' ') {
      previousNode = previousNode.previousSibling
    }

    if (!isVariableElement(previousNode)) {
      return false
    }

    const trailingSpace = previousNode.nextSibling
    previousNode.remove()
    if (trailingSpace instanceof Text && trailingSpace.textContent.startsWith(' ')) {
      trailingSpace.deleteData(0, 1)
      if (trailingSpace.textContent === '') {
        trailingSpace.remove()
      }
    }

    const serialized = serializeEditorContent(editor)
    lastEmittedValueRef.current = serialized
    selectionOffsetRef.current = getSelectionOffset(editor)
    onChange(serialized)
    return true
  }, [onChange])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return

      // Remove a highlighted badge on Backspace or Delete
      if ((event.key === 'Backspace' || event.key === 'Delete') && selectedBadgeRef.current) {
        event.preventDefault()
        const badge = selectedBadgeRef.current
        clearSelectedBadge()

        const trailingSpace = badge.nextSibling
        badge.remove()
        if (trailingSpace instanceof Text && trailingSpace.textContent.startsWith(' ')) {
          trailingSpace.deleteData(0, 1)
          if (trailingSpace.textContent === '') trailingSpace.remove()
        }

        const editor = editorRef.current
        if (editor) {
          const serialized = serializeEditorContent(editor)
          lastEmittedValueRef.current = serialized
          selectionOffsetRef.current = getSelectionOffset(editor)
          onChange(serialized)
        }
        return
      }

      if (pickerOpen && event.key === 'Escape') {
        event.preventDefault()
        setPickerOpen(false)
        setPickerQuery('')
        mentionRef.current = null
        return
      }

      if (event.key === 'Backspace' && removePreviousVariable()) {
        event.preventDefault()
      }
    },
    [clearSelectedBadge, disabled, onChange, pickerOpen, removePreviousVariable],
  )

  const handleInput = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return

    clearSelectedBadge()
    const serialized = serializeEditorContent(editor)
    lastEmittedValueRef.current = serialized
    selectionOffsetRef.current = getSelectionOffset(editor)

    onChange(serialized)
    syncMentionState()
  }, [clearSelectedBadge, onChange, syncMentionState])

  const handlePaste = useCallback(
    (event: ClipboardEvent<HTMLDivElement>) => {
      event.preventDefault()

      const text = event.clipboardData.getData('text/plain')
      const selection = window.getSelection()

      if (!selection || selection.rangeCount === 0) return

      selection.deleteFromDocument()
      selection.getRangeAt(0).insertNode(document.createTextNode(text))
      selection.collapseToEnd()
      handleInput()
    },
    [handleInput],
  )

  return (
    <>
      <VariablePickerBase
        open={pickerOpen}
        variables={extendedVariables}
        query={pickerQuery}
        onSelect={insertVariable}
        onOpenChange={(open) => {
          setPickerOpen(open)
          if (!open) {
            mentionRef.current = null
            setPickerQuery('')
          }
        }}
        onQueryChange={(query) => {
          setPickerQuery(query)
        }}
        trigger={
          <div
            className={cn(
              'border-b-input bg-paper hover:bg-paper-soft flex min-h-10 w-full flex-col items-start gap-2 rounded-none border-b-2 px-3 py-2 text-sm transition-[color,box-shadow] outline-none',
              pickerOpen && 'border-b-primary bg-paper-soft',
              error &&
                'border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
              disabled && 'pointer-events-none opacity-50',
              className,
            )}
            onMouseDown={(event) => {
              // Clicking on the outer wrapper (e.g. on a badge) should always
              // focus the inner contentEditable editor div.
              if (event.target !== editorRef.current) {
                event.preventDefault()
                editorRef.current?.focus()
                ensureEditorSelection()
              }
            }}
          >
            <div className="flex w-full justify-between gap-2">
              {customToolbar ? (
                customToolbar
              ) : (
                <Label className="truncate whitespace-nowrap">{label}</Label>
              )}
              {hideInsertButton ? null : (
                <div className="flex items-center gap-2">
                  <Separator orientation="vertical" className="w-full" />
                  <Button
                    type="button"
                    variant="ghost"
                    color="secondary"
                    size="icon-xs"
                    disableRipple
                    className="mt-0.5 shrink-0"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      focusEditor(editorRef.current)
                      mentionRef.current = null
                      setPickerQuery('')
                      setPickerOpen(true)
                    }}
                    aria-label={insertButtonLabel}
                  >
                    <BracketsIcon className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>

            <div
              id={id}
              ref={editorRef}
              role="textbox"
              aria-multiline="true"
              aria-invalid={!!error || undefined}
              aria-describedby={
                description ? `${id}-description` : error ? `${id}-error` : undefined
              }
              contentEditable={!disabled}
              suppressContentEditableWarning
              onInput={handleInput}
              onKeyDown={handleKeyDown}
              onFocus={ensureEditorSelection}
              onClick={(event) => {
                const target = event.target as HTMLElement
                const badge = target.closest('[data-variable-id]')
                const editor = editorRef.current

                if (badge && editor?.contains(badge) && isVariableElement(badge)) {
                  editor.focus()
                  clearSelectedBadge()
                  badge.setAttribute('data-selected', 'true')
                  selectedBadgeRef.current = badge

                  const selection = window.getSelection()
                  if (selection) {
                    const range = document.createRange()
                    range.setStartAfter(badge)
                    range.collapse(true)
                    selection.removeAllRanges()
                    selection.addRange(range)
                  }
                  return
                }

                clearSelectedBadge()
                ensureEditorSelection()
                syncMentionState()
              }}
              onBlur={clearSelectedBadge}
              onKeyUp={syncMentionState}
              onPaste={handlePaste}
              data-placeholder={placeholder}
              className={cn(
                'text-foreground flex-1 font-normal wrap-break-word whitespace-pre-wrap outline-none',
                'empty:before:text-muted-foreground empty:before:pointer-events-none empty:before:content-[attr(data-placeholder)]',
              )}
              style={{ minHeight: `${rows * 1.25}rem` }}
            />
          </div>
        }
      />
      {description && !error ? (
        <p id={`${id}-description`} className="text-muted-foreground text-xs">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
      <div className="sr-only" aria-live="polite">
        {pickerOpen
          ? `${filteredVariables.length} variables available.`
          : 'Variable picker closed.'}
      </div>
    </>
  )
}

function VariableInput<T extends FieldValues>({ control, name, ...props }: VariableInputProps<T>) {
  if (name && control) {
    return (
      <ControlWrapper
        name={name}
        control={control}
        render={({ value, onChange, helperText, error, ...field }) => (
          <VariableInputBase
            {...props}
            {...field}
            value={value}
            onChange={onChange}
            error={helperText}
          />
        )}
      />
    )
  }

  return <VariableInputBase {...props} />
}

export { VariableInput }
