import { createFileRoute, Outlet } from '@tanstack/react-router'

import DashboardHeader from '#/routes/_apps/-components/dashboard-header'

import AppsSideNavigation from './-components/apps-side-navigation'

export const Route = createFileRoute('/_apps_workflow/apps/$apps_uuid')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DashboardHeader />
      <main className="flex min-h-0 grow">
        <AppsSideNavigation />
        <div className="min-h-0 min-w-0 flex-1 grow">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
