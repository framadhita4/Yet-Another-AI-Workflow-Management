import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export default function useDeleteCollection(options?: UseMutationOptions<void, unknown, string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS, 'delete'],
    mutationFn: async (collectionUuid) => {
      await fetchHelper<void>(`/api/knowledge/collections/${collectionUuid}`, {
        method: 'DELETE',
      })
    },
    ...options,
    onSuccess: async (_d, variables, ...params) => {
      await queryClient.invalidateQueries({
        queryKey: [TAGS.KNOWLEDGE, variables, TAGS.DOCUMENTS],
      })
      await queryClient.invalidateQueries({
        queryKey: [TAGS.KNOWLEDGE, variables, TAGS.CHUNKS],
      })
      await queryClient.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })

      toast({
        variant: 'success',
        title: 'Collection deleted',
        description: 'The collection has been deleted.',
      })

      await options?.onSuccess?.(_d, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not delete collection.'

      toast({
        variant: 'destructive',
        title: 'Failed to delete collection',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
