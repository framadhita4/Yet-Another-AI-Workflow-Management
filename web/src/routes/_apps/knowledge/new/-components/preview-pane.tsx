import { LoaderCircleIcon, SearchIcon } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/layout/card'
import type { DocumentIngestProgress, KnowledgeChunkDto } from '#/lib/types/knowledge.type'

import type { WizardStep } from './wizard-stepper'

type Props = {
  chunks?: Array<KnowledgeChunkDto> | null
  isLoading?: boolean
  step: WizardStep
  ingestProgress?: Array<DocumentIngestProgress> | null
  estimatedChunkCount?: number
}

export default function PreviewPane({
  chunks,
  isLoading,
  step,
  ingestProgress,
  estimatedChunkCount,
}: Props) {
  const showIngestionSummary = step === 3 && ingestProgress !== null && ingestProgress !== undefined

  return (
    <Card className="flex h-full flex-col">
      <CardHeader outline>
        <CardTitle>
          {showIngestionSummary ? 'Ingestion' : 'Preview'}{' '}
          {estimatedChunkCount ? (
            <Badge variant="outline">{estimatedChunkCount} estimated chunks</Badge>
          ) : (
            ''
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 overflow-y-auto pt-4">
        {isLoading ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
            <LoaderCircleIcon className="size-6 animate-spin text-(--sea-ink-soft)" />
            <div className="text-sm text-(--sea-ink-soft)">Generating preview…</div>
          </div>
        ) : showIngestionSummary ? (
          <IngestionSummaryView ingestProgress={ingestProgress} />
        ) : chunks && chunks.length > 0 ? (
          <ChunkListView chunks={chunks} />
        ) : (
          <EmptyState />
        )}
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-center">
      <div className="bg-background grid size-10 place-items-center border border-(--border)">
        <SearchIcon className="size-4 text-(--sea-ink-soft)" />
      </div>
      <div className="text-sm font-semibold">No preview yet</div>
      <div className="max-w-72 text-xs text-(--sea-ink-soft)">
        Click <span className="font-semibold">Preview Chunk</span> in the settings panel to see how
        your documents will be split.
      </div>
    </div>
  )
}

function ChunkListView({ chunks }: { chunks: Array<KnowledgeChunkDto> }) {
  const embeddingUnits = chunks.reduce((n, c) => {
    if (c.parentChildGroup) return n + c.parentChildGroup.children.length
    return n + 1
  }, 0)

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs text-(--sea-ink-soft)">
        {chunks.length} preview block{chunks.length !== 1 ? 's' : ''}
        {embeddingUnits !== chunks.length && (
          <span>
            {' '}
            · {embeddingUnits} embedded chunk{embeddingUnits !== 1 ? 's' : ''}
          </span>
        )}
      </div>
      {chunks.map((chunk) =>
        chunk.parentChildGroup ? (
          <ParentChildPreviewBlock key={chunk.uuid} chunk={chunk} group={chunk.parentChildGroup} />
        ) : (
          <FlatChunkPreview key={chunk.uuid} chunk={chunk} />
        ),
      )}
    </div>
  )
}

function FlatChunkPreview({ chunk }: { chunk: KnowledgeChunkDto }) {
  return (
    <div className="bg-background border border-(--border) p-3">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="font-mono text-[10px] text-(--sea-ink-soft)">#{chunk.ordinal}</span>
        <span className="text-[10px] text-(--sea-ink-soft)">{chunk.documentName}</span>
        <span className="ml-auto font-mono text-[10px] text-(--sea-ink-soft)">
          {chunk.content.length} chars
        </span>
      </div>
      <p className="text-foreground text-xs leading-relaxed whitespace-pre-wrap">{chunk.content}</p>
    </div>
  )
}

function ParentChildPreviewBlock({
  chunk,
  group,
}: {
  chunk: KnowledgeChunkDto
  group: NonNullable<KnowledgeChunkDto['parentChildGroup']>
}) {
  return (
    <div className="bg-background border border-(--border) p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] text-(--sea-ink-soft)">#{chunk.ordinal}</span>
        <span className="bg-muted text-muted-foreground rounded-none px-2 py-0.5 font-mono text-[10px] uppercase">
          parent / child
        </span>
        <span className="text-[10px] text-(--sea-ink-soft)">{chunk.documentName}</span>
      </div>

      <div className="border-border mb-3 border-b pb-3">
        <div className="mb-1 text-[10px] font-medium tracking-wide text-(--sea-ink-soft) uppercase">
          Parent
        </div>
        <p className="text-foreground text-xs leading-relaxed whitespace-pre-wrap">
          {group.parent}
        </p>
        <div className="mt-1 font-mono text-[10px] text-(--sea-ink-soft)">
          {group.parent.length} chars
        </div>
      </div>

      <div className="border-border flex flex-col gap-2 border-l-2 pl-3">
        <div className="text-[10px] font-medium tracking-wide text-(--sea-ink-soft) uppercase">
          Child chunks (embedded)
        </div>
        {group.children.map((child, j) => (
          <div
            key={`${chunk.uuid}-child-${j}`}
            className="bg-paper-soft border border-(--border) p-2"
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="font-mono text-[10px] text-(--sea-ink-soft)">Child {j + 1}</span>
              <span className="ml-auto font-mono text-[10px] text-(--sea-ink-soft)">
                {child.length} chars
              </span>
            </div>
            <p className="text-foreground text-xs leading-relaxed whitespace-pre-wrap">{child}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const STATUS_COLORS: Record<string, string> = {
  queued: 'text-(--sea-ink-soft)',
  chunking: 'text-amber-600 dark:text-amber-400',
  embedding: 'text-blue-600 dark:text-blue-400',
  ready: 'text-emerald-600 dark:text-emerald-400',
  failed: 'text-destructive',
}

function IngestionSummaryView({
  ingestProgress,
}: {
  ingestProgress: Array<DocumentIngestProgress>
}) {
  const ready = ingestProgress.filter((p) => p.status === 'ready').length
  const total = ingestProgress.length
  const inFlight = ingestProgress.filter(
    (p) => p.status === 'chunking' || p.status === 'embedding',
  ).length
  const totalChunks = ingestProgress.reduce((s, p) => s + p.chunkCount, 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="border border-(--border) p-3">
          <div className="font-mono text-xl font-semibold">{total}</div>
          <div className="text-xs text-(--sea-ink-soft)">Documents</div>
        </div>
        <div className="border border-(--border) p-3">
          <div className="font-mono text-xl font-semibold">{ready}</div>
          <div className="text-xs text-(--sea-ink-soft)">Ready</div>
        </div>
        <div className="border border-(--border) p-3">
          <div className="font-mono text-xl font-semibold">{totalChunks}</div>
          <div className="text-xs text-(--sea-ink-soft)">Chunks</div>
        </div>
      </div>

      {inFlight > 0 && (
        <div className="flex items-center gap-2 text-xs text-(--sea-ink-soft)">
          <LoaderCircleIcon className="size-3.5 animate-spin" />
          Processing {inFlight} document{inFlight !== 1 ? 's' : ''}…
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {ingestProgress.map((item) => (
          <div key={item.id} className="flex items-center gap-3 border border-(--border) px-3 py-2">
            <div className="min-w-0 flex-1 truncate text-xs font-medium">{item.name}</div>
            {item.status === 'ready' && item.chunkCount > 0 && (
              <span className="font-mono text-[10px] text-(--sea-ink-soft)">
                {item.chunkCount}c
              </span>
            )}
            <span className={`text-xs font-medium capitalize ${STATUS_COLORS[item.status] ?? ''}`}>
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
