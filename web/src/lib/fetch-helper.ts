import { env } from '#/env'
import {
  clearBrowserAuthToken,
  clearBrowserRefreshToken,
  getBrowserAuthToken,
  getBrowserRefreshToken,
  setBrowserAuthToken,
  setBrowserRefreshToken,
} from '#/lib/auth-cookie'

import type { AuthResponse } from './types/auth.type'

const refreshAccessToken = (refreshToken: string) => {
  return fetchHelper<AuthResponse>('/api/auth/refresh', {
    method: 'POST',
    json: { refresh_token: refreshToken },
  })
}

export class FetchHelperError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'FetchHelperError'
    this.status = status
    this.body = body
  }
}

export type FetchHelperInit = Omit<RequestInit, 'body'> & {
  /** When set, serializes to JSON and sets `Content-Type: application/json`. */
  json?: unknown
  body?: RequestInit['body']
}

function resolveUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  const base = env.VITE_API_BASE_URL?.replace(/\/$/, '')
  if (!base) {
    throw new Error('VITE_API_BASE_URL is not set. Add it to .env.local for external API requests.')
  }
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const raw = await response.text()
  if (!raw) {
    return undefined
  }
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(raw) as unknown
    } catch {
      return raw
    }
  }
  return raw
}

/**
 * HTTP client for the external API. Use this from `src/services/*` only — do not call `fetch` directly for API traffic.
 */
export async function fetchHelper<T = unknown>(
  path: string,
  init: FetchHelperInit = {},
): Promise<T> {
  const { json: jsonBody, headers: initHeaders, body: rawBody, ...rest } = init

  const refreshToken = getBrowserRefreshToken()
  const accessToken = getBrowserAuthToken()

  const headers = new Headers(initHeaders)
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`)
    }
  }

  let body: BodyInit | null | undefined = rawBody
  if (jsonBody !== undefined) {
    body = JSON.stringify(jsonBody)
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
  }

  const response = await fetch(resolveUrl(path), {
    ...rest,
    headers,
    body: body ?? undefined,
  })

  const parsed = await parseResponseBody(response)

  if (!response.ok) {
    if (response.status === 401) {
      // best-effort refresh + retry once for browser calls
      const isAuthRefreshCall =
        path === '/api/auth/refresh' || path === '/api/auth/login' || path === '/api/auth/google'

      if (refreshToken && !isAuthRefreshCall) {
        try {
          const res = await refreshAccessToken(refreshToken)
          setBrowserAuthToken(res.token)
          setBrowserRefreshToken(res.refresh_token)

          const retryHeaders = new Headers(headers)
          if (accessToken && retryHeaders.get('Authorization')?.includes(accessToken)) {
            retryHeaders.set('Authorization', `Bearer ${res.token}`)
          }

          const retryResp = await fetch(resolveUrl(path), {
            ...rest,
            headers: retryHeaders,
            body: body ?? undefined,
          })
          const retryParsed = await parseResponseBody(retryResp)
          if (retryResp.ok) {
            return retryParsed as T
          }
        } catch {
          // ignore; fall through to standard error handling
        }

        clearBrowserAuthToken()
        clearBrowserRefreshToken()
        if (typeof window !== 'undefined') {
          // window.location.assign('/login')
        }
      }
    }

    let message = `Request failed with status ${response.status}`
    if (typeof parsed === 'object' && parsed !== null) {
      if ('message' in parsed && typeof (parsed as { message: unknown }).message === 'string') {
        message = (parsed as { message: string }).message
      } else if ('error' in parsed && typeof (parsed as { error: unknown }).error === 'string') {
        message = (parsed as { error: string }).error
      }
    }
    throw new FetchHelperError(message, response.status, parsed)
  }

  return parsed as T
}
