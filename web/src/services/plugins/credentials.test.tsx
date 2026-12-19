import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as toastModule from '#/lib/toast'
import useDeletePluginCredential from './useDeletePluginCredential'
import useUpsertPluginCredential from './useUpsertPluginCredential'

vi.mock('#/env', () => ({ env: { VITE_API_BASE_URL: 'http://localhost' } }))
vi.mock('#/lib/auth-cookie', () => ({
  getBrowserAuthToken: () => 'test-token',
  getBrowserRefreshToken: () => 'test-refresh',
  readAuthTokenFromCookieHeader: () => 'test-token',
  setBrowserAuthToken: () => {},
  setBrowserRefreshToken: () => {},
  clearBrowserAuthToken: () => {},
  clearBrowserRefreshToken: () => {},
}))

describe('plugin credentials services toast feedback', () => {
  let toastSpy: ReturnType<typeof vi.spyOn>
  let queryClient: QueryClient

  beforeEach(() => {
    toastSpy = vi.spyOn(toastModule, 'toast')
    queryClient = new QueryClient({
      defaultOptions: {
        mutations: { retry: false },
        queries: { retry: false },
      },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  it('triggers a success toast on successful upsert', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const { result } = renderHook(() => useUpsertPluginCredential(), { wrapper })

    result.current.mutate({
      pluginSlug: 'openai',
      credentialName: 'api_key',
      value: 'sk-test-key',
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'success',
      title: 'API key saved',
      description: 'Successfully updated API key.',
    })
  })

  it('triggers a destructive toast on failed upsert', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Invalid API key provided' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const { result } = renderHook(() => useUpsertPluginCredential(), { wrapper })

    result.current.mutate({
      pluginSlug: 'openai',
      credentialName: 'api_key',
      value: 'bad-key',
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'destructive',
      title: 'Failed to save API key',
      description: 'Invalid API key provided',
    })
  })

  it('triggers a success toast on successful delete', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 204,
        }),
      ),
    )

    const { result } = renderHook(() => useDeletePluginCredential(), { wrapper })

    result.current.mutate({
      pluginSlug: 'openai',
      credentialName: 'api_key',
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'success',
      title: 'API key removed',
      description: 'Successfully removed API key.',
    })
  })

  it('triggers a destructive toast on failed delete', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Cannot remove credential' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const { result } = renderHook(() => useDeletePluginCredential(), { wrapper })

    result.current.mutate({
      pluginSlug: 'openai',
      credentialName: 'api_key',
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'destructive',
      title: 'Failed to remove API key',
      description: 'Cannot remove credential',
    })
  })
})
