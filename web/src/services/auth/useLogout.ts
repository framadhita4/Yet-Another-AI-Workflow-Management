import type { UseMutationOptions } from '@tanstack/react-query'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import TAGS from '#/constant'
import { clearBrowserAuthToken, clearBrowserRefreshToken } from '#/lib/auth-cookie'
import { fetchHelper } from '#/lib/fetch-helper'

const useLogout = (options?: UseMutationOptions<void, unknown, string, unknown>) => {
  const qc = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (refreshToken: string) =>
      fetchHelper<void>('/api/auth/logout', {
        method: 'POST',
        json: { refresh_token: refreshToken },
      }),
    ...options,

    onSuccess: (...params) => {
      clearBrowserAuthToken()
      clearBrowserRefreshToken()
      void qc.invalidateQueries({ queryKey: [TAGS.AUTH] })

      navigate({ to: '/login', search: { redirect: window.location.pathname } })

      options?.onSuccess?.(...params)
    },
    mutationKey: [TAGS.AUTH],
  })
}

export default useLogout
