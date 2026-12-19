import { createFileRoute, Link } from '@tanstack/react-router'

import { PlusIcon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { EmptyState } from '#/components/ui/status-state/empty-state'
import { ErrorState } from '#/components/ui/status-state/error-state'
import { LoadingState } from '#/components/ui/status-state/loading-state'
import { Typography } from '#/components/ui/typography'
import useListCollections from '#/services/knowledge/useListCollections'

import KnowledgeCollectionCard from './-components/knowledge-collection-card'

export const Route = createFileRoute('/_apps/knowledge/')({
  component: RouteComponent,
})

function RouteComponent() {
  const collections = useListCollections()
  const data = collections.data ?? []

  return (
    <div className="flex h-full flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Typography variant="h6">Knowledge</Typography>
          <Typography variant="caption">Create and manage your RAG collections.</Typography>
        </div>

        <Button variant="default" endIcon={<PlusIcon />} asChild>
          <Link to="/knowledge/new">Create Collection</Link>
        </Button>
      </div>

      {collections.isLoading ? (
        <LoadingState
          preset="card-grid"
          title="Loading collections…"
          description="Fetching your knowledge collections."
        />
      ) : collections.isError ? (
        <ErrorState
          title="Could not load collections"
          description="Something went wrong while fetching your knowledge collections. Refresh the page or try again in a moment."
        />
      ) : data.length === 0 ? (
        <EmptyState
          showDefaultIcon
          title="No collections yet"
          description="Create a collection to start uploading documents and building your knowledge base."
          primaryAction={
            <Link to="/knowledge/new">
              <Button variant="secondary" className="rounded-none">
                Create Collection
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {data.map((c) => (
            <KnowledgeCollectionCard key={c.uuid} collection={c} />
          ))}
        </div>
      )}
    </div>
  )
}
