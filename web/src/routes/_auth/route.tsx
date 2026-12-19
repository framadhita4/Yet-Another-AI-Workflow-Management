import { createFileRoute, Link, Outlet } from '@tanstack/react-router'

import { Typography } from '#/components/ui/typography'

export const Route = createFileRoute('/_auth')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-(--border) px-12">
        <div className="layout-container border-x border-(--border) py-4">
          <Link to="/">
            <Typography variant="h2">YAWM</Typography>
          </Link>
        </div>
      </div>
      <div className="flex flex-1 flex-col border-b border-(--border) px-12">
        <div className="layout-container flex-1 border-x border-(--border)">
          <Outlet />
        </div>
      </div>
      <div className="h-12 border-b border-(--border) px-12">
        <div className="layout-container border-x border-(--border)"></div>
      </div>
    </div>
  )
}
