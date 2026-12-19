import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as toastModule from '#/lib/toast'
import useUploadFile from '#/services/uploads/useUploadFile'
import useAddDocument from './useAddDocument'
import useCreateCollection from './useCreateCollection'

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

describe('knowledge and upload services toast feedback', () => {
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

  it('triggers a destructive toast when useUploadFile fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: 'invalid uploaded file: Error parsing `multipart/form-data` request',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    )

    const { result } = renderHook(() => useUploadFile(), { wrapper })

    const fakeFile = new File(['dummy'], 'sample.pdf', { type: 'application/pdf' })
    result.current.mutate(fakeFile)

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'destructive',
      title: 'Upload failed',
      description:
        '"sample.pdf": invalid uploaded file: Error parsing `multipart/form-data` request',
    })
  })

  it('triggers a success toast when useCreateCollection succeeds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            uuid: 'col-1',
            name: 'Research Docs',
            description: null,
            documentCount: 0,
            ragConfig: {
              chunking: {
                mode: 'recursive',
                maxChunkLength: 500,
                chunkOverlap: 50,
              },
              indexing: {
                embeddingModel: 'text-embedding-3-small',
              },
            },
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    )

    const { result } = renderHook(() => useCreateCollection(), { wrapper })

    result.current.mutate({
      name: 'Research Docs',
      ragConfig: {
        chunking: {
          mode: 'recursive',
          maxChunkLength: 500,
          chunkOverlap: 50,
          separators: ['\n\n'],
          delimiter: '\n',
          parentChunkSize: 1000,
          parentChunkOverlap: 100,
          childChunkSize: 200,
          childChunkOverlap: 20,
          preserveStructure: true,
          replaceConsecutiveSpaces: true,
          removeUrlsAndEmails: false,
        },
        retrieval: {
          method: 'hybrid',
          topK: 5,
          hybridAlpha: 0.5,
          scoreThresholdEnabled: false,
          scoreThreshold: 0.5,
          rerankEnabled: false,
          rerankModel: '',
          rerankTopN: 3,
          hydeEnabled: false,
          multiQueryEnabled: false,
          multiQueryExpansions: 3,
        },
      },
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Collection created',
      description: 'Collection "Research Docs" has been created.',
    })
  })

  it('triggers a destructive toast when useCreateCollection fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: 'Collection name already exists',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    )

    const { result } = renderHook(() => useCreateCollection(), { wrapper })

    result.current.mutate({
      name: 'Duplicate',
      ragConfig: {
        chunking: {
          mode: 'recursive',
          maxChunkLength: 500,
          chunkOverlap: 50,
          separators: ['\n\n'],
          delimiter: '\n',
          parentChunkSize: 1000,
          parentChunkOverlap: 100,
          childChunkSize: 200,
          childChunkOverlap: 20,
          preserveStructure: true,
          replaceConsecutiveSpaces: true,
          removeUrlsAndEmails: false,
        },
        retrieval: {
          method: 'hybrid',
          topK: 5,
          hybridAlpha: 0.5,
          scoreThresholdEnabled: false,
          scoreThreshold: 0.5,
          rerankEnabled: false,
          rerankModel: '',
          rerankTopN: 3,
          hydeEnabled: false,
          multiQueryEnabled: false,
          multiQueryExpansions: 3,
        },
      },
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'destructive',
      title: 'Failed to create collection',
      description: 'Collection name already exists',
    })
  })

  it('triggers a destructive toast when useAddDocument fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: 'Document parsing failed',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    )

    const { result } = renderHook(() => useAddDocument(), { wrapper })

    result.current.mutate({
      collectionUuid: 'col-1',
      fileName: 'broken.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
      tempFileUuid: 'temp-1',
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(toastSpy).toHaveBeenCalledWith({
      variant: 'destructive',
      title: 'Failed to add document',
      description: '"broken.pdf": Document parsing failed',
    })
  })
})
