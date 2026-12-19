import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'

export default function useDeleteDocument(options?: UseMutationOptions<void, unknown, string>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.DOCUMENTS, 'delete'],
    mutationFn: async (documentUuid) => {
      await fetchHelper<void>(`/api/knowledge/documents/${documentUuid}`, {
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
        title: 'Document deleted',
        description: 'The document has been removed.',
      })

      options?.onSuccess?.(_d, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not delete document.'

      toast({
        variant: 'destructive',
        title: 'Failed to delete document',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
