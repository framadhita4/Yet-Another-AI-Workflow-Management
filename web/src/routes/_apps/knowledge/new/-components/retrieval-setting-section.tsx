import { FilterIcon } from 'lucide-react'
import type { FieldPath, FieldPathValue } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import { Badge } from '#/components/ui/badge'
import { Checkbox } from '#/components/ui/form/checkbox'
import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Slider } from '#/components/ui/form/slider'
import { Switch } from '#/components/ui/form/switch'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import type { RetrievalMethod } from '#/lib/types/knowledge.type'
import { cn } from '#/lib/utils'

import type { KnowledgeFormType } from '../-utils/knowledge.schema'

const RERANK_MODELS = ['bge-reranker-base', 'bge-reranker-large', 'cohere-rerank-v3'] as const

function MethodRow({
  title,
  description,
  active,
  badge,
  onClick,
  children,
}: {
  title: string
  description: string
  active: boolean
  badge?: React.ReactNode
  onClick: () => void
  children?: React.ReactNode
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick()
      }}
      className={cn(
        'bg-background hover:bg-accent/20 cursor-pointer border border-(--border) p-4 transition-colors',
        active ? 'border-primary' : '',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-sm font-semibold">{title}</div>
            {badge}
          </div>
          <div className="text-xs text-(--sea-ink-soft)">{description}</div>
        </div>
        <Checkbox checked={active} aria-label={`${title} selected`} />
      </div>

      {active ? <div className="mt-4">{children}</div> : null}
    </div>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (next: number) => void
  format?: (v: number) => string
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-medium">{label}</div>
        <div className="font-mono text-xs text-(--sea-ink-soft)">
          {format ? format(value) : value}
        </div>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(vals) => {
          const v = vals[0]
          if (typeof v === 'number') onChange(v)
        }}
      />
    </div>
  )
}

function SwitchRow({
  title,
  description,
  checked,
  onCheckedChange,
  badge,
  disabled,
}: {
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  badge?: React.ReactNode
  disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <div className="text-sm font-medium">{title}</div>
          {badge}
        </div>
        <div className="text-xs text-(--sea-ink-soft)">{description}</div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="shrink-0"
      />
    </div>
  )
}

function BaseRetrievalControls({
  value,
  onValueChange,
}: {
  value: KnowledgeFormType
  onValueChange: <TFieldName extends FieldPath<KnowledgeFormType>>(
    key: TFieldName,
    next: FieldPathValue<KnowledgeFormType, TFieldName>,
  ) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <SliderRow
        label="Top K"
        value={value.retrieval.topK}
        min={1}
        max={20}
        step={1}
        onChange={(next) => onValueChange('retrieval.topK', next)}
      />

      <SwitchRow
        title="Score threshold"
        description="Filter out low-similarity results below this score."
        checked={value.retrieval.scoreThresholdEnabled}
        onCheckedChange={(checked) => onValueChange('retrieval.scoreThresholdEnabled', checked)}
      />

      {value.retrieval.scoreThresholdEnabled && (
        <SliderRow
          label="Threshold"
          value={value.retrieval.scoreThreshold}
          min={0}
          max={1}
          step={0.01}
          format={(v) => v.toFixed(2)}
          onChange={(next) => onValueChange('retrieval.scoreThreshold', next)}
        />
      )}

      <SwitchRow
        title="Rerank model"
        description={`Shortlist the top ${value.retrieval.rerankTopN} candidates then apply a cross-encoder reranker for higher precision.`}
        checked={value.retrieval.rerankEnabled}
        onCheckedChange={(checked) => onValueChange('retrieval.rerankEnabled', checked)}
      />

      {value.retrieval.rerankEnabled && (
        <div className="flex flex-col gap-3">
          <Select
            value={value.retrieval.rerankModel}
            onValueChange={(next) => onValueChange('retrieval.rerankModel', next)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select rerank model" />
            </SelectTrigger>
            <SelectContent align="start">
              {RERANK_MODELS.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Rerank top N"
              value={value.retrieval.rerankTopN}
              onChange={(v) => onValueChange('retrieval.rerankTopN', v ?? 20)}
              min={value.retrieval.topK}
              step={5}
            />
          </div>
          <div className="text-xs text-(--sea-ink-soft)">
            Rerank top N must be ≥ top K. The reranker scores the shortlist and returns the final
            top K.
          </div>
        </div>
      )}
    </div>
  )
}

function QueryTransformControls({
  value,
  onValueChange,
}: {
  value: KnowledgeFormType
  onValueChange: <TFieldName extends FieldPath<KnowledgeFormType>>(
    key: TFieldName,
    next: FieldPathValue<KnowledgeFormType, TFieldName>,
  ) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm font-semibold">Query transforms</div>

      <SwitchRow
        title="HyDE"
        description="Generate a hypothetical answer to the query and embed it for retrieval. Improves recall for sparse queries."
        badge={<Badge variant="outline">Experimental</Badge>}
        checked={value.retrieval.hydeEnabled}
        onCheckedChange={(checked) => onValueChange('retrieval.hydeEnabled', checked)}
      />

      <SwitchRow
        title="Multi-query"
        description="Rephrase the query into multiple variants and merge results. Broadens recall for ambiguous queries."
        checked={value.retrieval.multiQueryEnabled}
        onCheckedChange={(checked) => onValueChange('retrieval.multiQueryEnabled', checked)}
      />

      {value.retrieval.multiQueryEnabled && (
        <NumberInput
          label="Expansions"
          value={value.retrieval.multiQueryExpansions}
          onChange={(v) => onValueChange('retrieval.multiQueryExpansions', v ?? 3)}
          min={2}
          max={8}
          step={1}
        />
      )}
    </div>
  )
}

export default function RetrievalSettingSection() {
  const form = useFormContext<KnowledgeFormType>()
  const value = form.watch()
  const onValueChange = <TFieldName extends FieldPath<KnowledgeFormType>>(
    key: TFieldName,
    next: FieldPathValue<KnowledgeFormType, TFieldName>,
  ) => {
    form.setValue(key, next, { shouldDirty: true })
  }

  const methods: Array<{
    method: RetrievalMethod
    title: string
    description: string
    badge?: React.ReactNode
  }> = [
    {
      method: 'vector',
      title: 'Vector Search',
      description: 'Dense semantic retrieval using embedding similarity.',
    },
    {
      method: 'fulltext',
      title: 'Full-Text Search',
      description: 'BM25 keyword retrieval. Fast and exact, good for structured docs.',
    },
    {
      method: 'hybrid',
      title: 'Hybrid Search',
      description: 'Combine vector + keyword signals using a weighted RRF merge.',
      badge: <Badge variant="secondary">Recommended</Badge>,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Retrieval Setting</CardTitle>
        <CardDescription>
          Configure the retrieval settings for your knowledge base. Choose the method you want to
          use to retrieve documents from your knowledge base.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-col gap-3">
          {methods.map(({ method, title, description, badge }) => (
            <MethodRow
              key={method}
              title={title}
              description={description}
              badge={badge}
              active={value.retrieval.method === method}
              onClick={() => onValueChange('retrieval.method', method)}
            >
              <div className="flex flex-col gap-4">
                {method === 'hybrid' && (
                  <SliderRow
                    label="Vector / keyword weight (alpha)"
                    value={value.retrieval.hybridAlpha}
                    min={0}
                    max={1}
                    step={0.05}
                    format={(v) =>
                      v === 0
                        ? 'Full keyword'
                        : v === 1
                          ? 'Full vector'
                          : `${Math.round(v * 100)}% vector`
                    }
                    onChange={(next) => onValueChange('retrieval.hybridAlpha', next)}
                  />
                )}

                <BaseRetrievalControls
                  value={value}
                  onValueChange={(key, next) => onValueChange(key, next)}
                />
                <div className="border-t border-(--border)" />
                <QueryTransformControls
                  value={value}
                  onValueChange={(key, next) => onValueChange(key, next)}
                />

                <div className="border-t border-(--border)" />

                <div className="flex items-start justify-between gap-3 opacity-50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FilterIcon className="size-4 text-(--sea-ink-soft)" />
                      <div className="text-sm font-medium">Metadata filters</div>
                      <Badge variant="outline">Coming soon</Badge>
                    </div>
                    <div className="text-xs text-(--sea-ink-soft)">
                      Filter retrieved chunks by document tags, date range, or custom attributes.
                    </div>
                  </div>
                </div>
              </div>
            </MethodRow>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
