import { createFileRoute } from '@tanstack/react-router'

import OpenAiKnowledgeWarning from '#/routes/_apps/knowledge/-components/open-ai-knowledge-warning'
import ChunkSearch from '#/routes/_apps/knowledge/$collection_uuid/-components/chunk-search'

export const Route = createFileRoute('/_apps/knowledge/$collection_uuid/search')({
  component: RouteComponent,
})

function RouteComponent() {
  const { collection_uuid } = Route.useParams()

  return (
    <div className="flex flex-col gap-6">
      <OpenAiKnowledgeWarning />
      <ChunkSearch collectionUuid={collection_uuid} />
    </div>
  )
}
