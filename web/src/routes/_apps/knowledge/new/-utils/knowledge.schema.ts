import { z } from 'zod'

import type {
  ChunkMode,
  RetrievalMethod,
  UploadedFileDto,
} from '../../../../../lib/types/knowledge.type'

export type UploadedDataSourceFile = {
  file: File
  upload?: UploadedFileDto
}

export const dataSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('files'), files: z.array(z.custom<UploadedDataSourceFile>()) }),
  z.object({ kind: z.literal('text'), title: z.string(), content: z.string() }),
  z.object({ kind: z.literal('url'), url: z.string(), crawlDepth: z.number() }),
])

export type DataSourceFormType = z.infer<typeof dataSourceSchema>
export const DEFAULT_DATA_SOURCE: DataSourceFormType = { kind: 'files', files: [] }

/** LangChain-style default hierarchy (escaped `\\n` matches server decode). */
export const DEFAULT_RECURSIVE_SEPARATORS: Array<string> = ['\\n\\n', '\\n', '. ', ' ', '']

export const chunkingSchema = z
  .object({
    mode: z.custom<ChunkMode>(),
    delimiter: z.string().min(1, 'Delimiter is required').default('\n\n'),
    separators: z.array(z.string()).default(() => [...DEFAULT_RECURSIVE_SEPARATORS]),
    maxChunkLength: z.number().min(128, 'Max chunk length must be at least 128 characters'),
    chunkOverlap: z.number().min(0, 'Chunk overlap must be at least 0 characters'),
    parentChunkSize: z.number().min(256, 'Parent chunk size must be at least 256 characters'),
    parentChunkOverlap: z.number().min(0, 'Parent overlap must be at least 0 characters'),
    childChunkSize: z.number().min(64, 'Child chunk size must be at least 64 characters'),
    childChunkOverlap: z.number().min(0, 'Child chunk overlap must be at least 0 characters'),
    replaceConsecutiveSpaces: z.boolean().default(true),
    removeUrlsAndEmails: z.boolean().default(false),
    preserveStructure: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.mode !== 'parent_child') return
    if (data.childChunkSize > data.parentChunkSize) {
      ctx.addIssue({
        code: 'custom',
        message: 'Child chunk size must not exceed parent chunk size',
        path: ['childChunkSize'],
      })
    }
    if (data.parentChunkOverlap >= data.parentChunkSize) {
      ctx.addIssue({
        code: 'custom',
        message: 'Parent overlap must be less than parent chunk size',
        path: ['parentChunkOverlap'],
      })
    }
    if (data.childChunkOverlap >= data.childChunkSize) {
      ctx.addIssue({
        code: 'custom',
        message: 'Child overlap must be less than child chunk size',
        path: ['childChunkOverlap'],
      })
    }
  })

export type ChunkingSettingsFormType = z.infer<typeof chunkingSchema>
export const DEFAULT_CHUNKING: ChunkingSettingsFormType = {
  mode: 'general',
  delimiter: '\\n\\n',
  separators: [...DEFAULT_RECURSIVE_SEPARATORS],
  maxChunkLength: 1024,
  chunkOverlap: 50,
  parentChunkSize: 2048,
  parentChunkOverlap: 0,
  childChunkSize: 512,
  childChunkOverlap: 50,
  replaceConsecutiveSpaces: true,
  removeUrlsAndEmails: false,
  preserveStructure: false,
}

export const indexingSchema = z.object({
  method: z.enum(['high_quality', 'economical']),
  contextualRetrieval: z.boolean().default(false),
  extractKeywords: z.boolean().default(true),
  embeddingProvider: z.string().min(1, 'Embedding provider is required'),
  embeddingModel: z.string().min(1, 'Embedding model is required'),
  normalizeEmbeddings: z.boolean().default(true),
  embeddingDimensions: z.number().optional(),
})

export type IndexingSettingsFormType = z.infer<typeof indexingSchema>
export const DEFAULT_INDEXING: IndexingSettingsFormType = {
  method: 'high_quality',
  contextualRetrieval: false,
  extractKeywords: true,
  embeddingProvider: 'yawm:openai',
  embeddingModel: 'text-embedding-3-large',
  normalizeEmbeddings: true,
}
export const retrievalSchema = z.object({
  method: z.custom<RetrievalMethod>(),
  hybridAlpha: z
    .number()
    .min(0, 'Hybrid alpha must be at least 0')
    .max(1, 'Hybrid alpha must be at most 1'),
  rerankEnabled: z.boolean().default(false),
  rerankModel: z.string().min(1, 'Rerank model is required'),
  rerankTopN: z.number().min(1, 'Rerank top N must be at least 1'),
  topK: z.number().min(1, 'Top K must be at least 1'),
  scoreThresholdEnabled: z.boolean().default(false),
  scoreThreshold: z
    .number()
    .min(0, 'Score threshold must be at least 0')
    .max(1, 'Score threshold must be at most 1'),
  hydeEnabled: z.boolean().default(false),
  multiQueryEnabled: z.boolean().default(false),
  multiQueryExpansions: z
    .number()
    .min(2, 'Multi-query expansions must be at least 2')
    .max(8, 'Multi-query expansions must be at most 8'),
})

export type RetrievalSettingsFormType = z.infer<typeof retrievalSchema>
export const DEFAULT_RETRIEVAL: RetrievalSettingsFormType = {
  method: 'vector',
  hybridAlpha: 0.5,
  rerankEnabled: false,
  rerankModel: 'bge-reranker-base',
  rerankTopN: 20,
  topK: 3,
  scoreThresholdEnabled: false,
  scoreThreshold: 0.5,
  hydeEnabled: false,
  multiQueryEnabled: false,
  multiQueryExpansions: 3,
}

export const resultChunksSchema = z.object({
  uuid: z.string(),
  documentUuid: z.string(),
  documentName: z.string(),
  ordinal: z.number(),
  content: z.string(),
  score: z.number().optional(),
  parentChildGroup: z
    .object({
      parent: z.string(),
      children: z.array(z.string()),
    })
    .optional(),
})

export type ResultChunksFormType = z.infer<typeof resultChunksSchema>
export const DEFAULT_RESULT_CHUNKS: Array<ResultChunksFormType> = []

export const knowledgeFormSchema = z.object({
  dataSource: dataSourceSchema,

  name: z.string().min(1, 'Name is required'),
  description: z.string(),

  chunking: chunkingSchema,

  indexing: indexingSchema,

  retrieval: retrievalSchema,

  result_chunks: z.array(resultChunksSchema),
  estimated_chunk_count: z.number().optional(),
})

export type KnowledgeFormType = z.infer<typeof knowledgeFormSchema>

export const initialKnowledgeForm: KnowledgeFormType = {
  dataSource: { kind: 'files', files: [] },

  name: '',
  description: '',

  chunking: DEFAULT_CHUNKING,

  indexing: DEFAULT_INDEXING,

  retrieval: DEFAULT_RETRIEVAL,

  result_chunks: DEFAULT_RESULT_CHUNKS,
  estimated_chunk_count: undefined,
}
