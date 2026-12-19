import { useMemo, useState } from 'react'

import { createFileRoute } from '@tanstack/react-router'

import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/status-state/skeleton'
import type { MarketplacePluginDto } from '#/lib/types/plugins.type'
import useInstallFromMarketplace from '#/services/plugins/useInstallFromMarketplace'
import useListPlugins from '#/services/plugins/useListPlugins'
import useSearchMarketplace from '#/services/plugins/useSearchMarketplace'

import { MarketplaceCard } from './-components/marketplace-card'
import { MarketplaceDetailSheet } from './-components/marketplace-detail-sheet'
import type { MarketplaceSortOption, MarketplaceViewMode } from './-components/marketplace-hero'
import { MarketplaceHero } from './-components/marketplace-hero'
import { MarketplaceTableView } from './-components/marketplace-table-view'

export const Route = createFileRoute('/_apps/plugins/marketplace/')({
  component: MarketplacePage,
})

function MarketplacePage() {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('all')
  const [signedOnly, setSignedOnly] = useState(false)
  const [autoUpdateCompatible, setAutoUpdateCompatible] = useState(false)
  const [sortBy, setSortBy] = useState<MarketplaceSortOption>('popular')
  const [viewMode, setViewMode] = useState<MarketplaceViewMode>('grid')

  const [inspectingPlugin, setInspectingPlugin] = useState<MarketplacePluginDto | null>(null)
  const [installingSlug, setInstallingSlug] = useState<string | null>(null)

  // Fetch marketplace items
  const { data: rawItems, isLoading } = useSearchMarketplace({ search: q || undefined })

  // Fetch installed plugins to cross-reference
  const { data: installedPlugins } = useListPlugins()

  const installedSlugs = useMemo(() => {
    return new Set((installedPlugins ?? []).map((p) => p.slug))
  }, [installedPlugins])

  const installMutation = useInstallFromMarketplace()

  const handleInstall = async (plugin: MarketplacePluginDto) => {
    try {
      setInstallingSlug(plugin.slug)
      await installMutation.mutateAsync({
        slug: plugin.slug,
        auto_update_mode: autoUpdateCompatible ? 'compatible' : 'off',
      })
    } catch {
      // Error toast is handled by useInstallFromMarketplace.
    } finally {
      setInstallingSlug(null)
    }
  }

  // Telemetry totals
  const totalCount = rawItems?.length ?? 0
  const signedCount = (rawItems ?? []).filter((p) => p.is_signed).length
  const totalDownloads = (rawItems ?? []).reduce((acc, p) => acc + (p.download_count || 0), 0)

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    let list = [...(rawItems ?? [])]

    // Category filter
    if (category !== 'all') {
      list = list.filter((p) => {
        const cat = (p.category || '').toLowerCase()
        const type = (p.plugin_type || '').toLowerCase()
        if (category === 'llm')
          return cat.includes('llm') || type.includes('model') || cat.includes('ai')
        if (category === 'db')
          return cat.includes('db') || cat.includes('storage') || cat.includes('database')
        if (category === 'compute')
          return cat.includes('compute') || cat.includes('process') || type.includes('compute')
        if (category === 'integration')
          return cat.includes('integration') || cat.includes('tool') || type.includes('tool')
        return cat.includes(category)
      })
    }

    // Signed only filter
    if (signedOnly) {
      list = list.filter((p) => p.is_signed)
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'popular') {
        return (b.download_count || 0) - (a.download_count || 0)
      }
      if (sortBy === 'name') {
        return a.display_name.localeCompare(b.display_name)
      }
      return b.version.localeCompare(a.version)
    })

    return list
  }, [rawItems, category, signedOnly, sortBy])

  return (
    <div className="bg-accent text-foreground -mx-46 -my-6 flex h-[calc(100%+3rem)] flex-col overflow-y-auto">
      {/* Hero & Minimal Filtration Console */}
      <MarketplaceHero
        q={q}
        setQ={setQ}
        category={category}
        setCategory={setCategory}
        signedOnly={signedOnly}
        setSignedOnly={setSignedOnly}
        autoUpdateCompatible={autoUpdateCompatible}
        setAutoUpdateCompatible={setAutoUpdateCompatible}
        sortBy={sortBy}
        setSortBy={setSortBy}
        viewMode={viewMode}
        setViewMode={setViewMode}
        totalCount={totalCount}
        signedCount={signedCount}
        totalDownloads={totalDownloads}
        installedCount={installedPlugins?.length ?? 0}
        filteredCount={filteredItems.length}
      />

      {/* Main Catalog Viewport */}
      <div className="mx-auto w-full max-w-7xl flex-1 px-6 py-8 md:px-12">
        {/* Results Header */}
        <div className="text-muted-foreground mb-6 flex items-center justify-between font-mono text-xs">
          <span>
            {filteredItems.length} {filteredItems.length === 1 ? 'extension' : 'extensions'}{' '}
            available
          </span>
          {(q || category !== 'all' || signedOnly) && (
            <button
              type="button"
              onClick={() => {
                setQ('')
                setCategory('all')
                setSignedOnly(false)
              }}
              className="hover:text-foreground cursor-pointer underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`loading-skel-${i}`}
                className="border-border bg-background space-y-4 rounded-none border p-5"
              >
                <div className="flex items-start gap-3">
                  <Skeleton className="size-9 rounded-none" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4 rounded-none" />
                    <Skeleton className="h-3 w-1/3 rounded-none" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full rounded-none" />
                <div className="border-border flex justify-between border-t pt-2">
                  <Skeleton className="h-3 w-16 rounded-none" />
                  <Skeleton className="h-6 w-16 rounded-none" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          /* Clean Minimal Empty State */
          <div className="border-border flex flex-col items-center justify-center border border-dashed px-6 py-16 text-center">
            <p className="text-foreground text-sm font-medium">No extensions found</p>
            <p className="text-muted-foreground mt-1 max-w-sm text-xs">
              We couldn't find any extensions matching your filters. Try clearing your search or
              adjusting category options.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="border-border mt-4 rounded-none font-mono text-xs"
              onClick={() => {
                setQ('')
                setCategory('all')
                setSignedOnly(false)
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Minimalist Grid */
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((plugin) => (
              <MarketplaceCard
                key={plugin.slug}
                plugin={plugin}
                isInstalled={installedSlugs.has(plugin.slug)}
                onInstall={handleInstall}
                isInstalling={installingSlug === plugin.slug}
                onInspect={setInspectingPlugin}
              />
            ))}
          </div>
        ) : (
          /* Minimalist Table */
          <MarketplaceTableView
            plugins={filteredItems}
            installedSlugs={installedSlugs}
            onInstall={handleInstall}
            installingSlug={installingSlug}
            onInspect={setInspectingPlugin}
          />
        )}
      </div>

      {/* Minimal Drawer for Specs */}
      <MarketplaceDetailSheet
        plugin={inspectingPlugin}
        open={Boolean(inspectingPlugin)}
        onOpenChange={(open) => {
          if (!open) setInspectingPlugin(null)
        }}
        isInstalled={Boolean(inspectingPlugin && installedSlugs.has(inspectingPlugin.slug))}
        autoUpdateCompatible={autoUpdateCompatible}
        onInstall={handleInstall}
        isInstalling={Boolean(inspectingPlugin && installingSlug === inspectingPlugin.slug)}
      />
    </div>
  )
}
