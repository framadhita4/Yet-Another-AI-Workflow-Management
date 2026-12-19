import { Link } from '@tanstack/react-router'

import {
  CheckCircleIcon,
  ClockIcon,
  DatabaseIcon,
  Layers2Icon,
  LoaderCircleIcon,
  SearchIcon,
  SparklesIcon,
  XCircleIcon,
  ZapIcon,
} from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/layout/card'
import type { DocumentIngestProgress, DocumentIngestStatus } from '#/lib/types/knowledge.type'
import { cn } from '#/lib/utils'

import type { DocumentProcessingState } from '..'
import { formatSeparatorsSummary } from '../-utils/separator-display'

type Props = {
  state: DocumentProcessingState
  isSaving: boolean
  ingestProgress: Array<DocumentIngestProgress> | null
  createdCollectionUuid: string | null
  onOpenCollection: () => void
}

const STATUS_CONFIG: Record<
  DocumentIngestStatus,
  { label: string; icon: React.ReactNode; className: string }
> = {
  queued: {
    label: 'Queued',
    icon: <ClockIcon className="size-3.5" />,
    className: 'text-(--sea-ink-soft)',
  },
  chunking: {
    label: 'Chunking',
    icon: <LoaderCircleIcon className="size-3.5 animate-spin" />,
    className: 'text-amber-600 dark:text-amber-400',
  },
  embedding: {
    label: 'Embedding',
    icon: <LoaderCircleIcon className="size-3.5 animate-spin" />,
    className: 'text-blue-600 dark:text-blue-400',
  },
  ready: {
    label: 'Ready',
    icon: <CheckCircleIcon className="size-3.5" />,
    className: 'text-emerald-600 dark:text-emerald-400',
  },
  failed: {
    label: 'Failed',
    icon: <XCircleIcon className="size-3.5" />,
    className: 'text-destructive',
  },
}

function StatusPill({ status }: { status: DocumentIngestStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={cn('flex items-center gap-1 text-xs font-medium', cfg.className)}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <div className="text-xs text-(--sea-ink-soft)">{label}</div>
      <div className="text-right text-xs font-medium">{value}</div>
    </div>
  )
}

export default function StepExecuteFinish({
  state,
  isSaving,
  ingestProgress,
  createdCollectionUuid,
  onOpenCollection,
}: Props) {
  const allDone =
    ingestProgress !== null &&
    ingestProgress.length > 0 &&
    ingestProgress.every((p) => p.status === 'ready' || p.status === 'failed')
  const anyFailed = ingestProgress?.some((p) => p.status === 'failed') ?? false
  const totalChunks = ingestProgress?.reduce((sum, p) => sum + p.chunkCount, 0) ?? 0

  const chunkModeLabel =
    state.chunking.mode === 'general'
      ? 'General'
      : state.chunking.mode === 'parent_child'
        ? 'Parent / Child'
        : 'Recursive'

  const retrievalLabel =
    state.retrieval.method === 'vector'
      ? 'Vector'
      : state.retrieval.method === 'fulltext'
        ? 'Full-Text'
        : 'Hybrid'

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader outline>
          <div className="flex items-center gap-2">
            <DatabaseIcon className="size-4 text-(--sea-ink-soft)" />
            <CardTitle>Collection summary</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="divide-y divide-(--border)">
            <SummaryRow label="Name" value={state.name || '—'} />
            {state.description && <SummaryRow label="Description" value={state.description} />}

            <div className="pt-2">
              <div className="flex items-center gap-1.5 pt-1 pb-1">
                <Layers2Icon className="size-3.5 text-(--sea-ink-soft)" />
                <span className="text-xs font-semibold tracking-wide text-(--sea-ink-soft) uppercase">
                  Chunking
                </span>
              </div>
              <SummaryRow label="Mode" value={chunkModeLabel} />
              {(state.chunking.mode === 'general' || state.chunking.mode === 'recursive') && (
                <>
                  <SummaryRow
                    label="Max chunk length"
                    value={`${state.chunking.maxChunkLength} chars`}
                  />
                  <SummaryRow label="Overlap" value={`${state.chunking.chunkOverlap} chars`} />
                  <SummaryRow
                    label="Separators"
                    value={formatSeparatorsSummary(state.chunking.separators)}
                  />
                </>
              )}
              {state.chunking.mode === 'parent_child' && (
                <>
                  <SummaryRow
                    label="Separators"
                    value={formatSeparatorsSummary(state.chunking.separators)}
                  />
                  <SummaryRow
                    label="Parent size"
                    value={`${state.chunking.parentChunkSize} chars`}
                  />
                  <SummaryRow
                    label="Parent overlap"
                    value={`${state.chunking.parentChunkOverlap} chars`}
                  />
                  <SummaryRow label="Child size" value={`${state.chunking.childChunkSize} chars`} />
                  <SummaryRow
                    label="Child overlap"
                    value={`${state.chunking.childChunkOverlap} chars`}
                  />
                </>
              )}
            </div>

            <div className="pt-2">
              <div className="flex items-center gap-1.5 pt-1 pb-1">
                <SparklesIcon className="size-3.5 text-(--sea-ink-soft)" />
                <span className="text-xs font-semibold tracking-wide text-(--sea-ink-soft) uppercase">
                  Indexing
                </span>
              </div>
              <SummaryRow
                label="Method"
                value={state.indexing.method === 'high_quality' ? 'High Quality' : 'Economical'}
              />
              <SummaryRow label="Embedding model" value={state.indexing.embeddingModel} />
              {state.indexing.embeddingDimensions && (
                <SummaryRow label="Dimensions" value={String(state.indexing.embeddingDimensions)} />
              )}
              {state.indexing.contextualRetrieval && (
                <SummaryRow
                  label="Contextual retrieval"
                  value={<Badge variant="secondary">On</Badge>}
                />
              )}
              {state.indexing.extractKeywords && (
                <SummaryRow
                  label="Keyword extraction"
                  value={<Badge variant="secondary">On</Badge>}
                />
              )}
            </div>

            <div className="pt-2">
              <div className="flex items-center gap-1.5 pt-1 pb-1">
                <SearchIcon className="size-3.5 text-(--sea-ink-soft)" />
                <span className="text-xs font-semibold tracking-wide text-(--sea-ink-soft) uppercase">
                  Retrieval defaults
                </span>
              </div>
              <SummaryRow label="Method" value={retrievalLabel} />
              {state.retrieval.method === 'hybrid' && (
                <SummaryRow
                  label="Hybrid alpha"
                  value={`${Math.round(state.retrieval.hybridAlpha * 100)}% vector`}
                />
              )}
              <SummaryRow label="Top K" value={String(state.retrieval.topK)} />
              {state.retrieval.rerankEnabled && (
                <SummaryRow
                  label="Rerank"
                  value={`${state.retrieval.rerankModel} (top ${state.retrieval.rerankTopN})`}
                />
              )}
              {state.retrieval.hydeEnabled && (
                <SummaryRow label="HyDE" value={<Badge variant="secondary">On</Badge>} />
              )}
              {state.retrieval.multiQueryEnabled && (
                <SummaryRow
                  label="Multi-query"
                  value={`${state.retrieval.multiQueryExpansions} expansions`}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader outline>
          <div className="flex items-center gap-2">
            <ZapIcon className="size-4 text-(--sea-ink-soft)" />
            <CardTitle>Ingestion progress</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {isSaving && ingestProgress === null && (
            <div className="flex items-center gap-2 py-4 text-sm text-(--sea-ink-soft)">
              <LoaderCircleIcon className="size-4 animate-spin" />
              Creating collection…
            </div>
          )}

          {ingestProgress !== null && ingestProgress.length === 0 && (
            <div className="py-4 text-sm text-(--sea-ink-soft)">No documents to ingest.</div>
          )}

          {ingestProgress !== null && ingestProgress.length > 0 && (
            <div className="flex flex-col gap-2">
              {ingestProgress.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 border border-(--border) px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{item.name}</div>
                    {item.status === 'ready' && item.chunkCount > 0 && (
                      <div className="text-xs text-(--sea-ink-soft)">{item.chunkCount} chunks</div>
                    )}
                    {item.error && <div className="text-destructive text-xs">{item.error}</div>}
                  </div>
                  <StatusPill status={item.status} />
                </div>
              ))}
            </div>
          )}

          {allDone && (
            <div
              className={cn(
                'mt-4 flex flex-col gap-3 border p-4',
                anyFailed
                  ? 'border-destructive/40 bg-destructive/5'
                  : 'border-emerald-600/30 bg-emerald-50/30 dark:bg-emerald-950/20',
              )}
            >
              {anyFailed ? (
                <div className="text-destructive text-sm font-medium">
                  Some documents failed to process. You can retry from the collection page.
                </div>
              ) : (
                <div className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  All documents processed successfully — {totalChunks} chunks indexed.
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button onClick={onOpenCollection} disabled={!createdCollectionUuid}>
                  Open collection
                </Button>
                <Button variant="secondary" asChild>
                  <Link to="/apps" search={{ category: undefined }}>
                    Use in workflow
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
