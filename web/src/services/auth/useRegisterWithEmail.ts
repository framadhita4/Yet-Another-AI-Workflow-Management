import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AuthResponse } from '#/lib/types/auth.type'

interface bodyType {
  email: string
  username: string
  password: string
  name: string
}

const useRegisterWithEmail = (
  options?: UseMutationOptions<AuthResponse, unknown, bodyType, unknown>,
) => {
  return useMutation({
    mutationFn: (body: bodyType) =>
      fetchHelper<AuthResponse>('/api/auth/register', {
        method: 'POST',
        json: body,
      }),
    mutationKey: [TAGS.AUTH],
    ...options,
  })
}

export default useRegisterWithEmail
