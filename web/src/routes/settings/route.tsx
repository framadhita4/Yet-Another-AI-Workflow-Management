import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { getServerSession } from '#/lib/server/auth-session'

export const Route = createFileRoute('/settings')({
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
  component: SettingsLayout,
})

function SettingsLayout() {
  return (
    <div className="min-h-[calc(100vh-8rem)] border-t border-(--line) bg-(--background)">
      <div className="page-wrap flex flex-col gap-6 px-4 py-8">
        <header className="border-b border-(--line) pb-4">
          <p className="island-kicker mb-1">Workspace</p>
          <h1 className="text-2xl font-semibold tracking-tight text-(--sea-ink)">Settings</h1>
          <p className="mt-1 max-w-2xl text-sm text-(--sea-ink-soft)">
            Manage provider connections for your workspace.
          </p>
        </header>
        <Outlet />
      </div>
    </div>
  )
}
