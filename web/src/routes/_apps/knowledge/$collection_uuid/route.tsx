import { createFileRoute, Outlet } from '@tanstack/react-router'

import CollectionHeaderNavigation from './-components/collection-header-navigation'

export const Route = createFileRoute('/_apps/knowledge/$collection_uuid')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="-my-6 flex min-h-0 flex-1 flex-col">
      <CollectionHeaderNavigation />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto py-6">
        <Outlet />
      </div>
    </div>
  )
}
