import { useQuery } from '@tanstack/react-query'

import TAGS from '#/constant'
import { getBrowserAuthToken } from '#/lib/auth-cookie'
import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeOpenAiPrereq } from '#/lib/types/knowledge.type'

export default function useKnowledgeOpenAiPrereq() {
  const hasToken = typeof document !== 'undefined' && !!getBrowserAuthToken()

  return useQuery({
    queryKey: [TAGS.KNOWLEDGE, 'openai-prereq'],
    queryFn: () => fetchHelper<KnowledgeOpenAiPrereq>('/api/knowledge/openai-prereq'),
    enabled: hasToken,
    staleTime: 60_000,
  })
}
