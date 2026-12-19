import type { ColumnDef } from '@tanstack/react-table'
import { createColumnHelper } from '@tanstack/react-table'

import { Trash2Icon } from 'lucide-react'

import type { BadgeProps } from '#/components/ui/badge'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { formatBytes } from '#/components/ui/form/file-dropzone'
import { Typography } from '#/components/ui/typography'
import type { KnowledgeDocumentDto, KnowledgeDocumentStatus } from '#/lib/types/knowledge.type'

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString()
}

function statusVariant(status: KnowledgeDocumentStatus): NonNullable<BadgeProps['variant']> {
  if (status === 'ready') return 'secondary'
  if (status === 'processing') return 'outline'
  return 'destructive'
}

function statusColor(status: KnowledgeDocumentStatus): NonNullable<BadgeProps['color']> {
  if (status === 'ready') return 'secondary'
  if (status === 'processing') return 'secondary'
  return 'destructive'
}

const columnHelper = createColumnHelper<KnowledgeDocumentDto>()

export type DocumentTableColumnsOptions = {
  onDelete: (uuid: string) => void
  isDeleting?: boolean
}

export function createDocumentTableColumns({
  onDelete,
  isDeleting = false,
}: DocumentTableColumnsOptions): Array<ColumnDef<KnowledgeDocumentDto, unknown>> {
  return [
    columnHelper.accessor('fileName', {
      header: 'Name',
      meta: { className: 'w-[42%] max-w-0 py-2' },
      cell: ({ row }) => (
        <div className="min-w-0">
          <Typography variant="body1" className="truncate font-medium">
            {row.original.fileName}
          </Typography>
          <Typography variant="caption" className="text-muted-foreground truncate">
            {formatTime(row.original.uploadedAt)}
          </Typography>
        </div>
      ),
    }),
    columnHelper.accessor('sizeBytes', {
      header: 'Size',
      meta: { className: 'w-[17%] font-mono text-xs' },
      cell: ({ getValue }) => formatBytes(getValue()),
    }),
    columnHelper.accessor('chunkCount', {
      header: 'Chunks',
      meta: { className: 'w-[17%] font-mono text-xs' },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      meta: { className: 'w-[17%]' },
      cell: ({ getValue }) => (
        <Badge
          variant={statusVariant(getValue())}
          className="font-mono"
          color={statusColor(getValue())}
        >
          {getValue()}
        </Badge>
      ),
    }),
    columnHelper.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      meta: { className: 'w-[7%] text-right p-0' },
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="icon-lg"
            color="destructive"
            disabled={isDeleting}
            className="size-15"
            onClick={() => onDelete(row.original.uuid)}
          >
            <Trash2Icon className="size-4" />
          </Button>
        </div>
      ),
    }),
  ] as Array<ColumnDef<KnowledgeDocumentDto, unknown>>
}
