import type {
  KnowledgeChunkDto,
  KnowledgeDocumentDto,
  UploadDocumentInput,
} from '#/lib/types/knowledge.type'
import { clamp, nowIso, sleep, uid } from '#/lib/utils/shared'

import { chunksByCollection, documentsByCollection, recomputeDocumentCount } from './store'

export async function listDocumentsStub(
  collectionUuid: string,
): Promise<Array<KnowledgeDocumentDto>> {
  await sleep(150)
  return (documentsByCollection.get(collectionUuid) ?? []).slice().sort((a, b) => {
    return b.uploadedAt.localeCompare(a.uploadedAt)
  })
}

export async function uploadDocumentStub(
  input: UploadDocumentInput,
): Promise<KnowledgeDocumentDto> {
  await sleep(150)

  const file = input.file
  const doc: KnowledgeDocumentDto = {
    uuid: uid('doc'),
    collectionUuid: input.collectionUuid,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    chunkCount: 0,
    status: 'processing',
    uploadedAt: nowIso(),
  }

  const docs = documentsByCollection.get(input.collectionUuid) ?? []
  documentsByCollection.set(input.collectionUuid, [doc, ...docs])
  recomputeDocumentCount(input.collectionUuid)

  setTimeout(() => {
    const list = documentsByCollection.get(input.collectionUuid) ?? []
    const idx = list.findIndex((d) => d.uuid === doc.uuid)
    if (idx < 0) return

    const chunkCount = clamp(Math.ceil(file.size / 2500), 2, 24)
    const updated: KnowledgeDocumentDto = { ...list[idx], status: 'ready', chunkCount }
    const next = list.slice()
    next[idx] = updated
    documentsByCollection.set(input.collectionUuid, next)

    const chunks = chunksByCollection.get(input.collectionUuid) ?? []
    const generated: Array<KnowledgeChunkDto> = Array.from({ length: chunkCount }).map((_, i) => ({
      uuid: uid('chunk'),
      documentUuid: updated.uuid,
      documentName: updated.fileName,
      ordinal: i + 1,
      content: `Chunk ${i + 1} from ${updated.fileName}. This is stub content for retrieval testing.`,
    }))
    chunksByCollection.set(input.collectionUuid, [...generated, ...chunks])
    recomputeDocumentCount(input.collectionUuid)
  }, 1000)

  return doc
}

export async function deleteDocumentStub(
  collectionUuid: string,
  documentUuid: string,
): Promise<void> {
  await sleep(150)

  const docs = documentsByCollection.get(collectionUuid) ?? []
  documentsByCollection.set(
    collectionUuid,
    docs.filter((d) => d.uuid !== documentUuid),
  )

  const chunks = chunksByCollection.get(collectionUuid) ?? []
  chunksByCollection.set(
    collectionUuid,
    chunks.filter((c) => c.documentUuid !== documentUuid),
  )

  recomputeDocumentCount(collectionUuid)
}
