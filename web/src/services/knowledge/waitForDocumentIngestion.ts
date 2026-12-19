import { fetchHelper } from '#/lib/fetch-helper'
import type { KnowledgeDocumentDto } from '#/lib/types/knowledge.type'

const POLL_INTERVAL_MS = 500
const MAX_ATTEMPTS = 240

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds))
}

export default async function waitForDocumentIngestion(
  collectionUuid: string,
  documentUuid: string,
): Promise<KnowledgeDocumentDto> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const documents = await fetchHelper<Array<KnowledgeDocumentDto>>(
      `/api/knowledge/collections/${collectionUuid}/documents`,
    )
    const document = documents.find((item) => item.uuid === documentUuid)
    if (document?.status === 'ready' || document?.status === 'failed') return document
    await delay(POLL_INTERVAL_MS)
  }

  throw new Error('Document ingestion did not finish within 120 seconds')
}
