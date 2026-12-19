import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import TAGS from '#/constant'
import { setBrowserAuthToken, setBrowserRefreshToken } from '#/lib/auth-cookie'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AuthResponse } from '#/lib/types/auth.type'

interface bodyType {
  code: string
}

const useLoginWithGoogle = (
  options?: UseMutationOptions<AuthResponse, unknown, bodyType, unknown>,
) => {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (body: bodyType) =>
      fetchHelper<AuthResponse>('/api/auth/google', {
        method: 'POST',
        json: body,
      }),
    ...options,
    onSuccess: (data, ...params) => {
      setBrowserAuthToken(data.token)
      setBrowserRefreshToken(data.refresh_token)

      qc.invalidateQueries({ queryKey: [TAGS.AUTH] })

      options?.onSuccess?.(data, ...params)
    },
    mutationKey: [TAGS.AUTH],
  })
}

export default useLoginWithGoogle
