import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AuthResponse } from '#/lib/types/auth.type'

const useRefreshAccessToken = (
  options?: UseMutationOptions<AuthResponse, unknown, string, unknown>,
) => {
  return useMutation({
    mutationFn: (refreshToken: string) =>
      fetchHelper<AuthResponse>('/api/auth/refresh', {
        method: 'POST',
        json: { refresh_token: refreshToken },
      }),
    mutationKey: [TAGS.AUTH],
    ...options,
  })
}

export default useRefreshAccessToken
