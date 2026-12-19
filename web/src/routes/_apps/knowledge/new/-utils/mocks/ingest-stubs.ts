import type {
  DocumentIngestProgress,
  IngestDocumentsInput,
  KnowledgeChunkDto,
  KnowledgeDocumentDto,
} from '#/lib/types/knowledge.type'
import { clamp, nowIso, sleep, uid } from '#/lib/utils/shared'

import { chunksByCollection, documentsByCollection, recomputeDocumentCount } from './store'

export async function ingestDocumentsStub(input: IngestDocumentsInput): Promise<void> {
  const progress: Array<DocumentIngestProgress> = input.sources.map((src, i) => ({
    id: `ingest_${i}`,
    name: src.kind === 'file' ? src.file.name : src.title || 'Pasted text',
    status: 'queued',
    chunkCount: 0,
  }))

  input.onProgress([...progress])

  for (let i = 0; i < progress.length; i++) {
    const item = progress[i]

    await sleep(200 + i * 100)
    item.status = 'chunking'
    input.onProgress([...progress])

    await sleep(400 + i * 150)
    item.status = 'embedding'
    input.onProgress([...progress])

    await sleep(500 + i * 200)

    const src = input.sources[i]
    const sizeBytes = src.kind === 'file' ? src.file.size : src.content.length
    const chunkCount = clamp(Math.ceil(sizeBytes / 800), 2, 32)

    item.status = 'ready'
    item.chunkCount = chunkCount
    input.onProgress([...progress])

    const doc: KnowledgeDocumentDto = {
      uuid: uid('doc'),
      collectionUuid: input.collectionUuid,
      fileName: item.name,
      mimeType: src.kind === 'file' ? src.file.type || 'application/octet-stream' : 'text/plain',
      sizeBytes,
      chunkCount,
      status: 'ready',
      uploadedAt: nowIso(),
    }

    const docs = documentsByCollection.get(input.collectionUuid) ?? []
    documentsByCollection.set(input.collectionUuid, [doc, ...docs])

    const existingChunks = chunksByCollection.get(input.collectionUuid) ?? []
    const generated: Array<KnowledgeChunkDto> = Array.from({ length: chunkCount }).map((_, j) => ({
      uuid: uid('chunk'),
      documentUuid: doc.uuid,
      documentName: doc.fileName,
      ordinal: j + 1,
      content: `Chunk ${j + 1} from ${doc.fileName}.`,
    }))
    chunksByCollection.set(input.collectionUuid, [...generated, ...existingChunks])
    recomputeDocumentCount(input.collectionUuid)
  }
}
