import { useMemo } from 'react'

import { DataTable } from '#/components/ui/data-table'
import { Typography } from '#/components/ui/typography'
import type { KnowledgeDocumentDto } from '#/lib/types/knowledge.type'

import { createDocumentTableColumns } from './document-table-columns'

export type DocumentTableViewProps = {
  data: Array<KnowledgeDocumentDto>
  isLoading?: boolean
  isError?: boolean
  isDeleting?: boolean
  onDelete: (uuid: string) => void
}

export function DocumentTableView({
  data,
  isLoading = false,
  isError = false,
  isDeleting = false,
  onDelete,
}: DocumentTableViewProps) {
  const columns = useMemo(
    () => createDocumentTableColumns({ onDelete, isDeleting }),
    [onDelete, isDeleting],
  )

  return (
    <div className="flex flex-col gap-3">
      <Typography variant="body1" className="font-semibold">
        Documents
      </Typography>

      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load documents."
        emptyMessage="No documents yet."
        getRowId={(row) => row.uuid}
      />
    </div>
  )
}
