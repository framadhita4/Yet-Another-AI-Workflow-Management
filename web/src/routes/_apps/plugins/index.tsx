import { useState } from 'react'

import { createFileRoute, Link } from '@tanstack/react-router'

import { ArrowRightIcon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import useListPlugins from '#/services/plugins/useListPlugins'

import PluginCard from './-components/plugin-card'
import PluginDrawer from './-components/plugin-drawer'

export const Route = createFileRoute('/_apps/plugins/')({
  component: PluginsIndexPage,
})

function PluginsIndexPage() {
  const { data: plugins, isLoading } = useListPlugins()
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)

  if (isLoading) {
    return <p className="text-sm text-(--sea-ink-soft)">Loading installed plugins…</p>
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-(--sea-ink-soft)">
            Installed plugins and LLM provider connections. Execution is handled by the plugin
            daemon (process isolation).
          </p>
          <Button asChild endIcon={<ArrowRightIcon />}>
            <Link to="/plugins/marketplace">Marketplace</Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {(plugins ?? []).map((p) => (
            <PluginCard key={p.slug} plugin={p} onOpen={() => setSelectedSlug(p.slug)} />
          ))}
        </div>
      </div>

      <PluginDrawer pluginSlug={selectedSlug} onClose={() => setSelectedSlug(null)} />
    </>
  )
}
