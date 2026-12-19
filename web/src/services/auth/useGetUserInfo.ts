'use client'

import type { UseQueryOptions } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { fetchHelper } from '#/lib/fetch-helper'
import type { AuthUserDto } from '#/lib/types/auth.type'

const useGetUserInfo = (options?: UseQueryOptions<AuthUserDto>) => {
  return useQuery<AuthUserDto>({
    queryKey: [TAGS.AUTH],
    async queryFn() {
      const result = await fetchHelper<AuthUserDto>('/api/auth/me')

      return result
    },
    enabled: typeof document !== 'undefined',
    ...options,
  })
}

export default useGetUserInfo
