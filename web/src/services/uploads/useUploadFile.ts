import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { FetchHelperError } from '#/lib/fetch-helper'
import { toast } from '#/lib/toast'
import type { UploadedFileDto } from '#/lib/types/knowledge.type'
import uploadFile from '#/lib/utils/uploadFile'

export default function useUploadFile(
  options?: UseMutationOptions<UploadedFileDto, unknown, File>,
) {
  return useMutation({
    mutationKey: [TAGS.UPLOADS, 'file'],
    mutationFn: async (file: File) => {
      return await uploadFile(file)
    },
    ...options,
    onError: (error, file, onMutateResult, context) => {
      const message =
        error instanceof FetchHelperError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not upload file.'

      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: file.name ? `"${file.name}": ${message}` : message,
      })

      options?.onError?.(error, file, onMutateResult, context)
    },
  })
}
