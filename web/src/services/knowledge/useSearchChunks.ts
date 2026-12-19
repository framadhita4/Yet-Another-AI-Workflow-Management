import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeChunkDto, SearchChunksInput } from '#/lib/types/knowledge.type'
import type { KnowledgeChunkApiDto } from '#/lib/utils/knowledge-api'
import { normalizeKnowledgeChunk } from '#/lib/utils/knowledge-api'

export default function useSearchChunks(
  options?: UseMutationOptions<Array<KnowledgeChunkDto>, unknown, SearchChunksInput>,
) {
  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.CHUNKS, 'search'],
    mutationFn: async (input) => {
      const chunks = await fetchHelper<Array<KnowledgeChunkApiDto>>(
        '/api/knowledge/chunks/search',
        {
          method: 'POST',
          json: input,
        },
      )
      return chunks.map(normalizeKnowledgeChunk)
    },
    ...options,
  })
}
