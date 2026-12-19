import type { CreateCollectionInput, KnowledgeCollectionDto } from '#/lib/types/knowledge.type'
import { nowIso, sleep, uid } from '#/lib/utils/shared'

import { chunksByCollection, collections, documentsByCollection } from './store'

export async function listCollectionsStub(): Promise<Array<KnowledgeCollectionDto>> {
  await sleep(150)
  return Array.from(collections.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function createCollectionStub(
  input: CreateCollectionInput,
): Promise<KnowledgeCollectionDto> {
  await sleep(200)

  const ts = nowIso()
  const ragConfig = input.ragConfig
  const collection: KnowledgeCollectionDto = {
    uuid: uid('kb'),
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    documentCount: 0,
    embeddingModel: ragConfig.indexing.embeddingModel,
    chunkSize: ragConfig.chunking.maxChunkLength,
    chunkOverlap: ragConfig.chunking.chunkOverlap,
    ragConfig,
    createdAt: ts,
    updatedAt: ts,
  }

  collections.set(collection.uuid, collection)
  documentsByCollection.set(collection.uuid, [])
  chunksByCollection.set(collection.uuid, [])

  return collection
}

export async function deleteCollectionStub(collectionUuid: string): Promise<void> {
  await sleep(150)
  collections.delete(collectionUuid)
  documentsByCollection.delete(collectionUuid)
  chunksByCollection.delete(collectionUuid)
}

export async function getCollectionStub(collectionUuid: string): Promise<KnowledgeCollectionDto> {
  await sleep(150)
  const c = collections.get(collectionUuid)
  if (!c) throw new Error('Collection not found')
  return c
}
