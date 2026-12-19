import { useState } from 'react'

import { PlusIcon, RotateCcwIcon, XIcon } from 'lucide-react'
import { useFormContext } from 'react-hook-form'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import { Typography } from '#/components/ui/typography'

import type { KnowledgeFormType } from '../../-utils/knowledge.schema'
import { DEFAULT_RECURSIVE_SEPARATORS } from '../../-utils/knowledge.schema'
import { formatSeparatorDisplay } from '../../-utils/separator-display'

export default function RecursiveSeparatorsField() {
  const { watch, setValue } = useFormContext<KnowledgeFormType>()
  const separators = watch('chunking.separators')
  const [draft, setDraft] = useState('')

  const updateSeparators = (next: Array<string>) => {
    setValue('chunking.separators', next, { shouldDirty: true, shouldValidate: true })
  }

  const addDraft = () => {
    updateSeparators([...separators, draft])
    setDraft('')
  }

  const addEmpty = () => {
    updateSeparators([...separators, ''])
  }

  const removeAt = (index: number) => {
    updateSeparators(separators.filter((_, i) => i !== index))
  }

  const resetDefaults = () => {
    updateSeparators([...DEFAULT_RECURSIVE_SEPARATORS])
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography variant="body1" weight="medium">
          Recursive separators
        </Typography>
        <div className="flex flex-wrap items-center">
          <Button type="button" variant="ghost" size="sm" onClick={resetDefaults}>
            <RotateCcwIcon className="size-3.5" />
            Reset defaults
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={addEmpty}>
            Add empty
          </Button>
        </div>
      </div>
      <Typography variant="caption" className="text-muted-foreground">
        Order matters: try larger breaks first (e.g. paragraphs), then smaller, ending with space or
        empty for character splits. Use <code className="text-xs">\n</code> in the field for
        newlines.
      </Typography>
      <div className="flex flex-wrap gap-2">
        {separators.map((sep, index) => (
          <Badge
            key={`sep-${index}`}
            variant="outline"
            className="flex max-w-full items-center gap-1 py-1 pr-1 normal-case"
          >
            <span className="truncate font-mono text-xs">{formatSeparatorDisplay(sep)}</span>
            <button
              type="button"
              className="rounded p-0.5 hover:bg-(--muted)"
              aria-label={`Remove separator ${index + 1}`}
              onClick={() => removeAt(index)}
            >
              <XIcon className="size-3.5 shrink-0" />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Typography variant="caption" className="text-muted-foreground mb-1 block">
          New separator
        </Typography>
        <div className="flex items-center gap-1">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={'e.g. \\n\\n or . '}
            className="font-mono text-sm"
          />
          <Button
            type="button"
            variant="secondary"
            className="shrink-0"
            size="sm"
            startIcon={<PlusIcon className="size-4" />}
            onClick={addDraft}
          >
            Add
          </Button>
        </div>
      </div>
    </div>
  )
}
