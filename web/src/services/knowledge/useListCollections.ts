import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeCollectionDto } from '#/lib/types/knowledge.type'
import type { KnowledgeCollectionApiDto } from '#/lib/utils/knowledge-api'
import { normalizeKnowledgeCollection } from '#/lib/utils/knowledge-api'

export default function useListCollections() {
  return useQuery({
    queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS],
    queryFn: async () => {
      const collections = await fetchHelper<Array<KnowledgeCollectionApiDto>>(
        '/api/knowledge/collections',
      )
      return collections.map(normalizeKnowledgeCollection) satisfies Array<KnowledgeCollectionDto>
    },
    enabled: typeof window !== 'undefined',
  })
}
