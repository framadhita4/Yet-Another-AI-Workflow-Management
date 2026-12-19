import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeDocumentDto } from '#/lib/types/knowledge.type'

export default function useListDocuments(collectionUuid: string | undefined) {
  return useQuery({
    queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.DOCUMENTS],
    queryFn: () =>
      fetchHelper<Array<KnowledgeDocumentDto>>(
        `/api/knowledge/collections/${collectionUuid}/documents`,
      ),
    enabled: typeof window !== 'undefined' && !!collectionUuid,
    refetchInterval: 5000,
  })
}
