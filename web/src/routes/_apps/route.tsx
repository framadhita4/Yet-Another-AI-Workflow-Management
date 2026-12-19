import { createFileRoute, Outlet } from '@tanstack/react-router'

import RouterProgress from '#/integrations/nprogress/router-progress'

import DashboardHeader from './-components/dashboard-header'

export const Route = createFileRoute('/_apps')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <>
      <RouterProgress />
      <div className="flex h-screen flex-col overflow-hidden">
        <DashboardHeader />
        <main className="bg-accent flex min-h-0 flex-1 flex-col overflow-hidden px-46 py-6">
          <Outlet />
        </main>
      </div>
    </>
  )
}
