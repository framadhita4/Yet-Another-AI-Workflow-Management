import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AuthUserDto } from '#/lib/types/auth.type'

interface bodyType {
  username: string
}

const useUpdateMe = (options?: UseMutationOptions<AuthUserDto, unknown, bodyType, unknown>) => {
  return useMutation({
    mutationFn: (body: bodyType) =>
      fetchHelper<AuthUserDto>('/api/auth/me', {
        method: 'PATCH',
        json: body,
      }),
    mutationKey: [TAGS.AUTH],
    ...options,
  })
}

export default useUpdateMe
