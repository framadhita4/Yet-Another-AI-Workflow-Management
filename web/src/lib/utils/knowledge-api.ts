import type {
  KnowledgeChunkDto,
  KnowledgeCollectionDto,
  RagConfig,
} from '#/lib/types/knowledge.type'

export type KnowledgeCollectionApiDto = {
  uuid: string
  name: string
  description?: string | null
  documentCount: number
  ragConfig: RagConfig
  createdAt: string
  updatedAt?: string | null
}

export type KnowledgeChunkApiDto = {
  uuid: string
  documentUuid: string
  ordinal: number
  content: string
  metadata?: Record<string, unknown>
  score?: number
}

export function normalizeKnowledgeCollection(
  collection: KnowledgeCollectionApiDto,
): KnowledgeCollectionDto {
  return {
    uuid: collection.uuid,
    name: collection.name,
    description: collection.description ?? undefined,
    documentCount: collection.documentCount,
    embeddingModel: collection.ragConfig.indexing.embeddingModel,
    chunkSize: collection.ragConfig.chunking.maxChunkLength,
    chunkOverlap: collection.ragConfig.chunking.chunkOverlap,
    ragConfig: collection.ragConfig,
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt ?? collection.createdAt,
  }
}

export function normalizeKnowledgeChunk(chunk: KnowledgeChunkApiDto): KnowledgeChunkDto {
  const documentName =
    typeof chunk.metadata?.documentName === 'string' ? chunk.metadata.documentName : 'Document'

  return {
    uuid: chunk.uuid,
    documentUuid: chunk.documentUuid,
    documentName,
    ordinal: chunk.ordinal,
    content: chunk.content,
    score: chunk.score,
  }
}
