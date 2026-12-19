import { SparklesIcon } from 'lucide-react'
import { useFormContext } from 'react-hook-form'

import { Alert, AlertDescription } from '#/components/ui/alert'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Switch } from '#/components/ui/form/switch'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'

import type { KnowledgeFormType } from '../-utils/knowledge.schema'

function MethodCard({
  title,
  description,
  badge,
  active,
  onClick,
}: {
  title: string
  description: string
  badge?: React.ReactNode
  active: boolean
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      color={active ? 'primary' : 'secondary'}
      onClick={onClick}
      className={cn(
        'bg-background flex h-fit w-full flex-col items-start gap-2 border border-(--border) p-4 text-left whitespace-normal',
        active ? 'border-primary' : '',
      )}
    >
      <div className="flex items-center gap-2">
        <Typography variant="body1">{title}</Typography>
        {badge}
      </div>
      <Typography className="mb-8" variant="caption">
        {description}
      </Typography>
    </Button>
  )
}

function EnrichmentRow({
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
    <div className="flex items-start justify-between gap-4">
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

export default function IndexMethodSection() {
  const form = useFormContext<KnowledgeFormType>()
  const value = form.watch()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal">Index Method</CardTitle>
        <CardDescription>
          Configure the index method for your knowledge base. Choose the method you want to use to
          index your documents.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <MethodCard
              title="High Quality"
              badge={<Badge variant="secondary">Recommended</Badge>}
              description="Captures key information through additional processing for more precise retrieval."
              active={value.indexing.method === 'high_quality'}
              onClick={() =>
                form.setValue('indexing.method', 'high_quality', {
                  shouldDirty: true,
                })
              }
            />
            <MethodCard
              title="Economical"
              description="Lightweight pipeline that trades off some accuracy for speed and cost."
              active={value.indexing.method === 'economical'}
              onClick={() =>
                form.setValue('indexing.method', 'economical', {
                  shouldDirty: true,
                })
              }
            />
          </div>

          {value.indexing.method === 'high_quality' && (
            <Alert variant="warning">
              <AlertDescription>
                Once embeddings are built in High Quality mode, reverting to Economical mode
                requires re-indexing the collection.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1 pl-1">
            <div className="flex items-center gap-2">
              <SparklesIcon className="size-4 text-(--sea-ink-soft)" />
              <Typography variant="body1" weight="medium">
                Enrichment
              </Typography>
            </div>
            <Typography variant="caption">
              Applied at ingestion time to improve retrieval quality.
            </Typography>
          </div>

          <div className="flex flex-col gap-4 border border-(--border) p-4">
            <EnrichmentRow
              title="Contextual retrieval"
              description="Prepend a short context summary to each chunk (Anthropic-style). Improves recall for out-of-context passages."
              badge={<Badge variant="outline">Anthropic</Badge>}
              checked={value.indexing.contextualRetrieval}
              onCheckedChange={(checked) =>
                form.setValue('indexing.contextualRetrieval', checked, { shouldDirty: true })
              }
              disabled={value.indexing.method === 'economical'}
            />

            <div className="border-t border-(--border)" />

            <EnrichmentRow
              title="Extract keywords for BM25"
              description="Run lightweight keyword extraction per chunk to power full-text and hybrid retrieval without a separate keyword index."
              checked={value.indexing.extractKeywords}
              onCheckedChange={(checked) =>
                form.setValue('indexing.extractKeywords', checked, { shouldDirty: true })
              }
            />
          </div>

          {value.indexing.contextualRetrieval && value.indexing.method === 'economical' && (
            <Typography variant="caption">
              Contextual retrieval is only available with the High Quality index method.
            </Typography>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
