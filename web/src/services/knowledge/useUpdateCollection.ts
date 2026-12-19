import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { KnowledgeCollectionDto, UpdateCollectionInput } from '#/lib/types/knowledge.type'
import type { KnowledgeCollectionApiDto } from '#/lib/utils/knowledge-api'
import { normalizeKnowledgeCollection } from '#/lib/utils/knowledge-api'

export default function useUpdateCollection(
  options?: UseMutationOptions<KnowledgeCollectionDto, unknown, UpdateCollectionInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS, 'update'],
    mutationFn: async ({ uuid, ...input }) => {
      const collection = await fetchHelper<KnowledgeCollectionApiDto>(
        `/api/knowledge/collections/${uuid}`,
        {
          method: 'PUT',
          json: input,
        },
      )
      return normalizeKnowledgeCollection(collection)
    },
    ...options,
    onSuccess: async (data, variables, ...params) => {
      await queryClient.invalidateQueries({
        queryKey: [TAGS.KNOWLEDGE, variables.uuid, TAGS.COLLECTIONS],
      })
      await queryClient.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })

      toast({
        variant: 'success',
        title: 'Collection updated',
        description: `Collection "${data.name}" has been updated.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not update collection.'

      toast({
        variant: 'destructive',
        title: 'Failed to update collection',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
