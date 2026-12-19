import { useEffect } from 'react'

import { useFormContext } from 'react-hook-form'

import { NumberInput } from '#/components/ui/form/number-input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Switch } from '#/components/ui/form/switch'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import { Typography } from '#/components/ui/typography'
import useListEmbeddingProviders from '#/services/plugins/useListEmbeddingProviders'

import type { KnowledgeFormType } from '../-utils/knowledge.schema'

export default function EmbeddingModelSection() {
  const form = useFormContext<KnowledgeFormType>()
  const value = form.watch()
  const { groups, isLoading, isError } = useListEmbeddingProviders()

  const selectedModel = groups
    .find((group) => group.provider === value.indexing.embeddingProvider)
    ?.models.find((model) => model.id === value.indexing.embeddingModel)
  const supportsDimensions = selectedModel?.tags.includes('configurable-dimensions') ?? false
  const selectedValue = `${value.indexing.embeddingProvider}::${value.indexing.embeddingModel}`

  useEffect(() => {
    if (isLoading || selectedModel || groups.length === 0) return
    const firstGroup = groups[0]
    const firstModel = firstGroup.models[0]
    form.setValue('indexing.embeddingProvider', firstGroup.provider)
    form.setValue('indexing.embeddingModel', firstModel.id)
    form.setValue('indexing.embeddingDimensions', undefined)
  }, [form, groups, isLoading, selectedModel])

  if (value.indexing.method === 'economical') return null

  function handleModelChange(next: string) {
    const group = groups.find((candidate) =>
      candidate.models.some((model) => `${candidate.provider}::${model.id}` === next),
    )
    const model = group?.models.find((candidate) => `${group.provider}::${candidate.id}` === next)
    if (!group || !model) return
    form.setValue('indexing.embeddingModel', model.id, { shouldDirty: true })
    form.setValue('indexing.embeddingProvider', group.provider, { shouldDirty: true })
    form.setValue('indexing.embeddingDimensions', undefined, { shouldDirty: true })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Embedding Model</CardTitle>
        <CardDescription>
          Models are loaded from enabled provider plugins that expose the embedding category.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Select
              value={selectedValue}
              onValueChange={handleModelChange}
              label="Embedding model"
              disabled={isLoading || groups.length === 0}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={isLoading ? 'Loading embedding plugins…' : 'Select embedding model'}
                />
              </SelectTrigger>
              <SelectContent align="start">
                {groups.map((group) => (
                  <SelectGroup key={group.provider}>
                    <SelectLabel>{group.label}</SelectLabel>
                    {group.models.map((model) => (
                      <SelectItem
                        key={`${group.provider}:${model.id}`}
                        value={`${group.provider}::${model.id}`}
                      >
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            <Typography variant="caption">
              {isError
                ? 'Embedding plugins could not be loaded.'
                : groups.length === 0 && !isLoading
                  ? 'Install and enable a provider plugin with an embedding model first.'
                  : 'This provider and model are fixed after the first document is ingested.'}
            </Typography>
          </div>

          {supportsDimensions && (
            <div className="flex flex-col gap-1.5">
              <NumberInput
                label="Dimensions (optional)"
                value={value.indexing.embeddingDimensions ?? undefined}
                onChange={(dimensions) =>
                  form.setValue('indexing.embeddingDimensions', dimensions ?? undefined, {
                    shouldDirty: true,
                  })
                }
                min={64}
                step={64}
                placeholder="Model default"
              />
              <Typography variant="caption">
                Leave blank to use the provider model default.
              </Typography>
            </div>
          )}

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-medium">Normalize embeddings</div>
              <div className="text-xs text-(--sea-ink-soft)">
                L2-normalize vectors before storing for cosine-similarity search.
              </div>
            </div>
            <Switch
              checked={value.indexing.normalizeEmbeddings}
              onCheckedChange={(checked) =>
                form.setValue('indexing.normalizeEmbeddings', checked, { shouldDirty: true })
              }
              className="shrink-0"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
