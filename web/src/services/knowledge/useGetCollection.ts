import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeCollectionApiDto } from '#/lib/utils/knowledge-api'
import { normalizeKnowledgeCollection } from '#/lib/utils/knowledge-api'

export default function useGetCollection(collectionUuid: string | undefined) {
  return useQuery({
    queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.COLLECTIONS],
    queryFn: async () => {
      const collection = await fetchHelper<KnowledgeCollectionApiDto>(
        `/api/knowledge/collections/${collectionUuid}`,
      )
      return normalizeKnowledgeCollection(collection)
    },
    enabled: typeof window !== 'undefined' && !!collectionUuid,
  })
}
