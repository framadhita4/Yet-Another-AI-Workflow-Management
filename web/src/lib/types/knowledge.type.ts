export type KnowledgeOpenAiPrereq = {
  embeddingUsesOpenAi: boolean
  llmUsesOpenAi: boolean
  openAiPluginInstalled: boolean
  openAiApiKeyConfigured: boolean
}

export type ChunkMode = 'general' | 'parent_child' | 'recursive'
export type IndexMethod = 'high_quality' | 'economical'
export type RetrievalMethod = 'vector' | 'fulltext' | 'hybrid'
export type DocumentIngestStatus = 'queued' | 'chunking' | 'embedding' | 'ready' | 'failed'

export type RagConfig = {
  chunking: {
    mode: ChunkMode
    delimiter: string
    /** RecursiveCharacterTextSplitter-style hierarchy (largest break first). */
    separators: Array<string>
    maxChunkLength: number
    chunkOverlap: number
    parentChunkSize: number
    parentChunkOverlap: number
    childChunkSize: number
    childChunkOverlap: number
    replaceConsecutiveSpaces: boolean
    removeUrlsAndEmails: boolean
    preserveStructure: boolean
  }
  indexing: {
    method: IndexMethod
    contextualRetrieval: boolean
    extractKeywords: boolean
    embeddingProvider: string
    embeddingModel: string
    normalizeEmbeddings: boolean
    embeddingDimensions: number | undefined
  }
  retrieval: {
    method: RetrievalMethod
    topK: number
    hybridAlpha: number
    scoreThresholdEnabled: boolean
    scoreThreshold: number
    rerankEnabled: boolean
    rerankModel: string
    rerankTopN: number
    hydeEnabled: boolean
    multiQueryEnabled: boolean
    multiQueryExpansions: number
  }
}

export type DocumentIngestProgress = {
  id: string
  name: string
  status: DocumentIngestStatus
  chunkCount: number
  error?: string
}

export type KnowledgeCollectionDto = {
  uuid: string
  name: string
  description?: string
  documentCount: number
  embeddingModel: string
  chunkSize: number
  chunkOverlap: number
  ragConfig: RagConfig
  createdAt: string
  updatedAt: string
}

export type KnowledgeDocumentStatus = 'processing' | 'ready' | 'failed'

export type KnowledgeDocumentDto = {
  uuid: string
  collectionUuid: string
  fileName: string
  mimeType: string
  sizeBytes: number
  chunkCount: number
  status: KnowledgeDocumentStatus
  errorMessage?: string
  uploadedAt: string
}

export type KnowledgeChunkDto = {
  uuid: string
  documentUuid: string
  documentName: string
  ordinal: number
  content: string
  score?: number
  /** When present (chunk preview, parent/child mode), render hierarchical preview */
  parentChildGroup?: {
    parent: string
    children: Array<string>
  }
}

export type CreateCollectionInput = {
  name: string
  description?: string
  ragConfig: RagConfig
}

export type UpdateCollectionInput = {
  uuid: string
  name?: string
  description?: string | null
  ragConfig?: RagConfig
}

export type UploadDocumentInput = {
  collectionUuid: string
  file: File
}

export type AddDocumentInput = {
  collectionUuid: string
  fileName: string
  mimeType: string
  sizeBytes: number
  tempFileUuid: string
}

export type SearchChunksInput = {
  collectionUuid: string
  query: string
  topK: number
}

export type UploadedFileDto = {
  uuid: string
  fileName: string
  mimeType: string
  sizeBytes: number
}

export type PreviewChunksBaseInput = {
  mode: ChunkMode
  maxChunkLength: number
  delimiter: string
  /** Decoded on the server like delimiter (`\\n` → newline). */
  separators: Array<string>
  chunkOverlap: number
  parentChunkSize: number
  parentChunkOverlap: number
  childChunkSize: number
  childChunkOverlap: number
  replaceConsecutiveSpaces?: boolean
  removeUrlsAndEmails?: boolean
  preserveStructure?: boolean
}

export type PreviewChunkItem =
  | { kind: 'text'; content: string }
  | { kind: 'parent_child'; parent: string; children: Array<string> }

export type PreviewChunksInput =
  | (PreviewChunksBaseInput & {
      sourceKind: 'text'
      text: string
    })
  | (PreviewChunksBaseInput & {
      sourceKind: 'file'
      fileUuid: string
    })

export type PreviewChunksResponse = {
  chunks: Array<PreviewChunkItem>
  estimated_chunk_total: number
}

export type IngestSource =
  | { kind: 'file'; file: File }
  | { kind: 'text'; title: string; content: string }

export type IngestDocumentsInput = {
  collectionUuid: string
  sources: Array<IngestSource>
  onProgress: (progress: Array<DocumentIngestProgress>) => void
}

export type QueryKnowledgeInput = {
  collectionUuid: string
  query: string
  topK?: number
  model?: string
}

export type QaChatMessage = {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<KnowledgeChunkDto>
}
