import { useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import useDeleteDocument from '#/services/knowledge/useDeleteDocument'
import useListDocuments from '#/services/knowledge/useListDocuments'

import { DocumentTableView } from './document-table-view'

type Props = {
  collectionUuid: string
}

export default function DocumentTable({ collectionUuid }: Props) {
  const qc = useQueryClient()
  const docs = useListDocuments(collectionUuid)
  const data = docs.data ?? []

  const del = useDeleteDocument({
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.DOCUMENTS] })
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.CHUNKS] })
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })
    },
  })

  return (
    <DocumentTableView
      data={data}
      isLoading={docs.isLoading}
      isError={docs.isError}
      isDeleting={del.isPending}
      onDelete={(uuid) => void del.mutateAsync(uuid)}
    />
  )
}
