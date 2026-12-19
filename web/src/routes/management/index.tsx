import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/management/')({
  component: ManagementHome,
})

function ManagementHome() {
  return (
    <section className="island-shell rounded-sm border border-[var(--line)] p-6">
      <h2 className="mb-2 text-lg font-semibold text-[var(--sea-ink)]">Overview</h2>
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
        Add management tools and dashboards here. Child routes under{' '}
        <code className="bg-muted rounded-sm px-1 py-0.5 text-xs">/management</code> inherit this
        layout and the login requirement.
      </p>
    </section>
  )
}
