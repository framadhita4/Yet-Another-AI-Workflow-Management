import { createFileRoute, Link } from '@tanstack/react-router'

import { PlusIcon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { EmptyState } from '#/components/ui/status-state/empty-state'
import { ErrorState } from '#/components/ui/status-state/error-state'
import { LoadingState } from '#/components/ui/status-state/loading-state'
import { Typography } from '#/components/ui/typography'
import useListApps from '#/services/apps/useListApps'

import AppsCard from './-components/apps-card'
import AppsCategoryNavigation from './-components/apps-category-navigation'

export const Route = createFileRoute('/_apps/apps/')({
  validateSearch: (search: Record<string, unknown>) => ({
    category: typeof search.category === 'string' ? search.category : undefined,
  }),
  component: RouteComponent,
})

function RouteComponent() {
  const { category } = Route.useSearch()
  const { data, isLoading, isPending, isError } = useListApps(category)
  const apps = data || []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Typography variant="h6">Apps</Typography>
          <Typography variant="caption">Create and manage workflow applications.</Typography>
        </div>

        <Link to="/apps/new">
          <Button className="rounded-none" endIcon={<PlusIcon />}>
            Create App
          </Button>
        </Link>
      </div>

      <AppsCategoryNavigation />

      {(isLoading || isPending) && (
        <LoadingState
          preset="card-grid"
          title="Loading apps…"
          description="Fetching your workflow applications."
        />
      )}

      {isError && (
        <ErrorState
          title="Could not load apps"
          description="Something went wrong while fetching your apps. Refresh the page or try again in a moment."
        />
      )}

      {apps.length === 0 && !isLoading && !isPending && !isError ? (
        <EmptyState
          showDefaultIcon
          title="No apps yet"
          description="Create your first workflow app to start building orchestrations."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {apps.map((app) => (
            <AppsCard key={app.uuid} app={app} />
          ))}
        </div>
      )}
    </div>
  )
}
