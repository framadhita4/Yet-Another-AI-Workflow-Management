import type {
  KnowledgeChunkDto,
  KnowledgeCollectionDto,
  KnowledgeDocumentDto,
} from '#/lib/types/knowledge.type'
import { nowIso } from '#/lib/utils/shared'

export const collections = new Map<string, KnowledgeCollectionDto>()
export const documentsByCollection = new Map<string, Array<KnowledgeDocumentDto>>()
export const chunksByCollection = new Map<string, Array<KnowledgeChunkDto>>()

export function recomputeDocumentCount(collectionUuid: string) {
  const c = collections.get(collectionUuid)
  if (!c) return
  const docs = documentsByCollection.get(collectionUuid) ?? []
  collections.set(collectionUuid, { ...c, documentCount: docs.length, updatedAt: nowIso() })
}
