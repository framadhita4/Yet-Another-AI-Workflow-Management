import { useState } from 'react'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { NumberInput } from '#/components/ui/form/number-input'
import { TextField } from '#/components/ui/form/text-input'
import { Typography } from '#/components/ui/typography'
import type { KnowledgeChunkDto } from '#/lib/types/knowledge.type'
import useSearchChunks from '#/services/knowledge/useSearchChunks'

type Props = {
  collectionUuid: string
}

function scorePct(score?: number) {
  if (score === undefined) return 0
  return Math.round(score * 100)
}

function ChunkRow({ chunk }: { chunk: KnowledgeChunkDto }) {
  const [open, setOpen] = useState(false)
  const pct = scorePct(chunk.score)

  return (
    <div className="bg-background flex flex-col gap-2 border border-(--border) p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{chunk.documentName}</div>
          <div className="font-mono text-xs text-(--sea-ink-soft)">
            chunk {chunk.ordinal} · {chunk.uuid}
          </div>
        </div>
        {chunk.score !== undefined ? (
          <Badge variant="secondary" className="font-mono">
            {pct}%
          </Badge>
        ) : null}
      </div>

      {chunk.score !== undefined ? (
        <div className="bg-accent h-1 w-full overflow-hidden rounded-none">
          <div className="bg-primary h-full" style={{ width: `${pct}%` }} />
        </div>
      ) : null}

      <div className="text-sm whitespace-pre-wrap">
        {open
          ? chunk.content
          : `${chunk.content.slice(0, 220)}${chunk.content.length > 220 ? '…' : ''}`}
      </div>

      {chunk.content.length > 220 ? (
        <Button variant="ghost" size="xs" className="self-start" onClick={() => setOpen((v) => !v)}>
          {open ? 'Show less' : 'Show more'}
        </Button>
      ) : null}
    </div>
  )
}

export default function ChunkSearch({ collectionUuid }: Props) {
  const [query, setQuery] = useState('')
  const [topK, setTopK] = useState<number>(5)

  const search = useSearchChunks()
  const canSearch = query.trim().length > 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Typography variant="body1" className="font-semibold">
          Retrieval test
        </Typography>

        <div className="flex w-full flex-col gap-1 md:flex-row">
          <TextField
            label="Query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            containerClassName="w-full"
          />
          <NumberInput
            label="topK"
            value={topK}
            onChange={(v) => setTopK(v ?? 5)}
            min={1}
            max={50}
            containerClassName="w-52"
          />

          <Button
            isLoading={search.isPending}
            disabled={!canSearch}
            size="sm"
            className="mt-auto w-32"
            onClick={() => void search.mutateAsync({ collectionUuid, query, topK })}
          >
            Run search
          </Button>
        </div>
      </div>

      {search.data ? (
        <div className="flex flex-col gap-3">
          <Typography variant="body1" className="font-semibold">
            Results
          </Typography>
          {search.data.length === 0 ? (
            <div className="text-sm text-(--sea-ink-soft)">No matches.</div>
          ) : (
            <div className="flex flex-col gap-3">
              {search.data.map((c) => (
                <ChunkRow key={c.uuid} chunk={c} />
              ))}
            </div>
          )}
        </div>
      ) : null}

      <details className="bg-background border border-(--border) p-4">
        <summary className="cursor-pointer text-sm font-semibold">Browse all chunks</summary>
        <div className="mt-4">
          <div className="text-sm text-(--sea-ink-soft)">
            Run a search to inspect chunks from this collection.
          </div>
        </div>
      </details>
    </div>
  )
}
