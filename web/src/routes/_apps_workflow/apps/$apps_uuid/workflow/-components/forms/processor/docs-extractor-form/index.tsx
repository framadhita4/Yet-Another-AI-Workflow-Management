import { PlusIcon, Trash2Icon } from 'lucide-react'
import { useFieldArray, useWatch } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Switch } from '#/components/ui/form/switch'
import { Textarea } from '#/components/ui/form/textarea'
import type {
  DocsExtractorNodeData,
  DocsExtractorOutputFormat,
  DocsExtractorSourceType,
} from '#/lib/workflow/types/nodes/processor'

import { useNodeForm } from '../../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../../types'

const SOURCE_TYPES: ReadonlyArray<{ value: DocsExtractorSourceType; label: string }> = [
  { value: 'url', label: 'URL' },
  { value: 'file_upload', label: 'File Upload' },
  { value: 'variable', label: 'Variable Ref' },
]

const OUTPUT_FORMATS: ReadonlyArray<{ value: DocsExtractorOutputFormat; label: string }> = [
  { value: 'markdown', label: 'Markdown' },
  { value: 'plain_text', label: 'Plain Text' },
  { value: 'json', label: 'JSON' },
]

function SectionHeader({ title, actions }: { title: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs font-semibold tracking-wider uppercase">
      <span>{title}</span>
      {actions}
    </div>
  )
}

export function DocsExtractorForm({
  nodeId,
  nodeData: d,
  updateNodeData,
}: NodeConfigFormProps<DocsExtractorNodeData>) {
  const { control } = useNodeForm<DocsExtractorNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: d.parameters,
  })

  const {
    fields: sourceFields,
    append: appendSource,
    remove: removeSource,
  } = useFieldArray({ control, name: 'sources' })

  const chunkingEnabled = useWatch({ control, name: 'chunking' })

  return (
    <div className="flex flex-col gap-6 pb-2">
      {/* ── Sources ───────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Sources"
          actions={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Add source"
              aria-label="Add extraction source"
              onClick={() => appendSource({ type: 'url', value: '' })}
            >
              <PlusIcon className="size-3.5" />
            </Button>
          }
        />

        {sourceFields.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            No sources configured. Add a URL, file upload, or variable reference.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {sourceFields.map((field, idx) => (
              <div key={field.id} className="flex min-w-0 items-start gap-1.5">
                {/* Source type selector */}
                <div className="w-28 shrink-0">
                  <Select control={control} name={`sources.${idx}.type`}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SOURCE_TYPES.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Source value */}
                <Input
                  control={control}
                  name={`sources.${idx}.value`}
                  className="min-w-0 flex-1"
                  aria-label={`Source ${idx + 1} value`}
                  placeholder={
                    field.type === 'url'
                      ? 'https://example.com/doc'
                      : field.type === 'variable'
                        ? '{{ variable }}'
                        : 'Auto-detected on run'
                  }
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0"
                  aria-label="Remove source"
                  onClick={() => removeSource(idx)}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Output format ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Output Format
        </Label>
        <Select control={control} name="outputFormat">
          <SelectTrigger className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OUTPUT_FORMATS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* ── Content selector ──────────────────────────────────────── */}
      <Textarea
        control={control}
        name="contentSelector"
        label="Content Selector"
        placeholder="Optional CSS selector or JSONPath to scope extraction (e.g. article.main, $.data)"
        rows={2}
        className="font-mono text-xs"
      />

      {/* ── Metadata extraction ───────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="extract-metadata" className="text-sm font-normal">
            Extract Metadata
          </Label>
          <span className="text-muted-foreground text-[10px]">Title, author, date, language…</span>
        </div>
        <Switch control={control} name="extractMetadata" id="extract-metadata" />
      </div>

      {/* ── Chunking ──────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="chunking" className="text-sm font-normal">
              Chunking
            </Label>
            <span className="text-muted-foreground text-[10px]">
              Split content into overlapping windows
            </span>
          </div>
          <Switch control={control} name="chunking" id="chunking" />
        </div>

        {chunkingEnabled && (
          <div className="flex flex-col gap-2 border-l-2 border-(--border) pl-4">
            <NumberInput
              control={control}
              name="chunkSize"
              label="Chunk size (tokens)"
              min={64}
              max={8192}
              step={64}
              showControls
            />
            <NumberInput
              control={control}
              name="chunkOverlap"
              label="Chunk overlap (tokens)"
              min={0}
              max={512}
              step={8}
              showControls
            />
          </div>
        )}
      </div>
    </div>
  )
}
