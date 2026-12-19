import { createFileRoute } from '@tanstack/react-router'

import OpenAiKnowledgeWarning from '../-components/open-ai-knowledge-warning'
import DocumentTable from './-components/document-table'
import DocumentUpload from './-components/document-upload'

export const Route = createFileRoute('/_apps/knowledge/$collection_uuid/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { collection_uuid } = Route.useParams()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <OpenAiKnowledgeWarning />

      <div className="flex min-h-0 flex-1 flex-col gap-6">
        <DocumentUpload collectionUuid={collection_uuid} />
        <DocumentTable collectionUuid={collection_uuid} />
      </div>
    </div>
  )
}
