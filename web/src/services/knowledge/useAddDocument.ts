import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { AddDocumentInput, KnowledgeDocumentDto } from '#/lib/types/knowledge.type'

export default function useAddDocument(
  options?: UseMutationOptions<KnowledgeDocumentDto, unknown, AddDocumentInput>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, TAGS.DOCUMENTS, 'add'],
    mutationFn: (input) =>
      fetchHelper<KnowledgeDocumentDto>('/api/knowledge/documents', {
        method: 'POST',
        json: input,
      }),
    ...options,
    onSuccess: async (data, variables, ...params) => {
      await queryClient.invalidateQueries({
        queryKey: [TAGS.KNOWLEDGE, variables.collectionUuid, TAGS.DOCUMENTS],
      })
      await queryClient.invalidateQueries({
        queryKey: [TAGS.KNOWLEDGE, variables.collectionUuid, TAGS.CHUNKS],
      })
      await queryClient.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })

      toast({
        variant: 'success',
        title: 'Document added',
        description: `Document "${data.fileName}" has been added.`,
      })

      await options?.onSuccess?.(data, variables, ...params)
    },
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not add document.'

      toast({
        variant: 'destructive',
        title: 'Failed to add document',
        description: variables.fileName ? `"${variables.fileName}": ${message}` : message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
