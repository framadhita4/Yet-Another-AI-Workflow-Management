import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { getServerSession } from '#/lib/server/auth-session'

export const Route = createFileRoute('/management')({
  beforeLoad: async ({ location }) => {
    const session = await getServerSession()
    if (!session?.user) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
      })
    }
    return { user: session.user }
  },
  component: ManagementLayout,
})

function ManagementLayout() {
  return (
    <div className="min-h-[calc(100vh-8rem)] border-t border-[var(--line)] bg-[var(--background)]">
      <div className="page-wrap flex flex-col gap-6 px-4 py-8">
        <header className="border-b border-[var(--line)] pb-4">
          <p className="island-kicker mb-1">Administration</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--sea-ink)]">
            Management
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--sea-ink-soft)]">
            Signed-in users only. Use the header to sign out when you are done.
          </p>
        </header>
        <Outlet />
      </div>
    </div>
  )
}
