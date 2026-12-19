import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { CreateCollectionInput, KnowledgeCollectionDto } from '#/lib/types/knowledge.type'
import type { KnowledgeCollectionApiDto } from '#/lib/utils/knowledge-api'
import { normalizeKnowledgeCollection } from '#/lib/utils/knowledge-api'

export default function useCreateCollection(
  options?: UseMutationOptions<KnowledgeCollectionDto, unknown, CreateCollectionInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS, 'create'],
    mutationFn: async (input) => {
      const collection = await fetchHelper<KnowledgeCollectionApiDto>(
        '/api/knowledge/collections',
        {
          method: 'POST',
          json: input,
        },
      )
      return normalizeKnowledgeCollection(collection)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      await queryClient.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })

      toast({
        variant: 'success',
        title: 'Collection created',
        description: `Collection "${data.name}" has been created.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not create collection.'

      toast({
        variant: 'destructive',
        title: 'Failed to create collection',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
