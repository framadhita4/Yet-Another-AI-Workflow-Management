import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { DatabaseIcon, Trash2Icon } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '#/components/ui/context-menu'
import { Card, CardHeader } from '#/components/ui/layout/card'
import { Typography } from '#/components/ui/typography'
import TAGS from '#/constant'
import type { KnowledgeCollectionDto } from '#/lib/types/knowledge.type'
import useDeleteCollection from '#/services/knowledge/useDeleteCollection'

type Props = {
  collection: KnowledgeCollectionDto
}

export default function KnowledgeCollectionCard({ collection }: Props) {
  const qc = useQueryClient()
  const del = useDeleteCollection({
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })
    },
  })

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <Card
          component={Button}
          variant="ghost"
          className="h-auto min-h-44 w-full items-start justify-start text-start"
          asChild
        >
          <Link to="/knowledge/$collection_uuid" params={{ collection_uuid: collection.uuid }}>
            <CardHeader className="flex w-full flex-col gap-3 px-1 py-2">
              <div className="flex w-full items-start gap-2">
                <div className="grid size-9 place-items-center border border-(--border) bg-(--muted)">
                  <DatabaseIcon className="size-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <Typography variant="body1" className="-mb-1 truncate font-semibold">
                    {collection.name}
                  </Typography>
                  <Typography variant="caption" className="line-clamp-2">
                    {collection.description ?? '—'}
                  </Typography>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="font-mono">
                  {collection.documentCount} docs
                </Badge>
                <Badge variant="secondary" className="font-mono">
                  {collection.embeddingModel}
                </Badge>
              </div>
            </CardHeader>
          </Link>
        </Card>
      </ContextMenuTrigger>

      <ContextMenuContent alignOffset={4}>
        <ContextMenuItem
          className="text-destructive"
          disabled={del.isPending}
          startIcon={<Trash2Icon className="size-4" />}
          onClick={() => {
            void del.mutateAsync(collection.uuid)
          }}
        >
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
