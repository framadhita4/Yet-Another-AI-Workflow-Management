import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

import { readAuthTokenFromCookieHeader } from '#/lib/auth-cookie'
import { fetchHelper } from '#/lib/fetch-helper'

import type { AuthUserDto } from '../types/auth.type'

export type ServerSession = {
  user: AuthUserDto
}

export const getServerSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ServerSession | null> => {
    const request = getRequest()
    const token = readAuthTokenFromCookieHeader(request.headers.get('cookie'))
    if (!token) {
      return null
    }
    try {
      const user = await fetchHelper<AuthUserDto>('/api/auth/me', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      })
      return { user }
    } catch {
      return null
    }
  },
)
