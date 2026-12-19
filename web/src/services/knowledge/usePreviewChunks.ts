import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError, fetchHelper } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { PreviewChunksInput, PreviewChunksResponse } from '#/lib/types/knowledge.type'

export default function usePreviewChunks(
  options?: UseMutationOptions<PreviewChunksResponse, unknown, PreviewChunksInput>,
) {
  return useMutation({
    mutationKey: [TAGS.KNOWLEDGE, 'preview-chunks'],
    mutationFn: async (input) => {
      return await fetchHelper<PreviewChunksResponse>('/api/knowledge/chunks/preview', {
        method: 'POST',
        json: {
          mode: input.mode,
          source_kind: input.sourceKind,
          text: input.sourceKind === 'text' ? input.text : undefined,
          file_uuid: input.sourceKind === 'file' ? input.fileUuid : undefined,
          max_chunk_length: input.maxChunkLength,
          delimiter: input.delimiter,
          separators: input.separators,
          chunk_overlap: input.chunkOverlap,
          parent_chunk_size: input.parentChunkSize,
          parent_chunk_overlap: input.parentChunkOverlap,
          child_chunk_size: input.childChunkSize,
          child_chunk_overlap: input.childChunkOverlap,
          replace_consecutive_spaces: input.replaceConsecutiveSpaces ?? false,
          remove_urls_and_emails: input.removeUrlsAndEmails ?? false,
          preserve_structure: input.preserveStructure ?? false,
        },
      })
    },
    ...options,
    onError: (error, variables, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not generate preview.'

      toast({
        variant: 'destructive',
        title: 'Preview failed',
        description: message,
      })

      options?.onError?.(error, variables, onMutateResult, context)
    },
  })
}
