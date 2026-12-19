import { useEffect, useRef } from 'react'

import { Link } from '@tanstack/react-router'

import { ArrowLeft, LayoutGrid, Search, Table, X } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { Switch } from '#/components/ui/form/switch'
import { cn } from '#/lib/utils'
import { Typography } from '#/components/ui/typography'

export type MarketplaceSortOption = 'popular' | 'name' | 'version'
export type MarketplaceViewMode = 'grid' | 'table'

interface MarketplaceHeroProps {
  q: string
  setQ: (val: string) => void
  category: string
  setCategory: (val: string) => void
  signedOnly: boolean
  setSignedOnly: (val: boolean) => void
  autoUpdateCompatible: boolean
  setAutoUpdateCompatible: (val: boolean) => void
  sortBy: MarketplaceSortOption
  setSortBy: (val: MarketplaceSortOption) => void
  viewMode: MarketplaceViewMode
  setViewMode: (val: MarketplaceViewMode) => void
  totalCount: number
  signedCount: number
  totalDownloads: number
  installedCount: number
  filteredCount: number
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'llm', label: 'Models & LLM' },
  { id: 'db', label: 'Databases' },
  { id: 'compute', label: 'Compute' },
  { id: 'integration', label: 'Integrations' },
]

export function MarketplaceHero({
  q,
  setQ,
  category,
  setCategory,
  signedOnly,
  setSignedOnly,
  autoUpdateCompatible,
  setAutoUpdateCompatible,
  sortBy,
  setSortBy,
  viewMode,
  setViewMode,
  totalCount,
  signedCount,
  totalDownloads,
  installedCount,
  filteredCount,
}: MarketplaceHeroProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="border-border bg-accent border-b">
      <div className="mx-auto w-full max-w-7xl px-6 pt-10 pb-8 md:px-12">
        {/* Top Header Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-muted-foreground flex items-center gap-2 font-mono text-xs tracking-wider uppercase">
              <span>Catalog Registry</span>
              <span>/</span>
              <span className="text-foreground">Extensions</span>
            </div>

            <Typography variant="h1">Marketplace</Typography>

            <Typography>
              Discover and install verified extensions, model providers, and runtime integrations.
            </Typography>

            {/* Minimal Inline Telemetry */}
            {/* <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
              <span>
                <strong className="text-foreground font-normal">{totalCount}</strong> extensions
              </span>
              <span>•</span>
              <span>
                <strong className="text-foreground font-normal">{signedCount}</strong> verified
              </span>
              <span>•</span>
              <span>
                <strong className="text-foreground font-normal">
                  {totalDownloads.toLocaleString()}
                </strong>{' '}
                installs
              </span>
            </div> */}
          </div>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-border bg-background gap-1.5 self-start rounded-none font-mono text-xs"
          >
            <Link to="/plugins">
              <ArrowLeft className="size-3.5" />
              Installed ({installedCount})
            </Link>
          </Button>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-8 space-y-4">
          {/* Search Input */}
          <div className="border-border bg-background focus-within:border-primary relative flex items-center border transition-colors">
            <div className="text-muted-foreground pointer-events-none pl-3.5">
              <Search className="size-4" />
            </div>

            <Input
              ref={searchInputRef}
              className="placeholder:text-muted-foreground/60 w-full rounded-none border-0 bg-transparent py-5 pr-20 pl-3 text-sm focus:ring-0 focus-visible:ring-0"
              placeholder="Search extensions by name, author, or keyword..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />

            <div className="flex items-center gap-2 pr-3">
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="text-muted-foreground hover:text-foreground cursor-pointer p-1"
                  title="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <kbd className="border-border text-muted-foreground hidden items-center border px-1.5 py-0.5 font-mono text-[10px] select-none sm:inline-flex">
                /
              </kbd>
            </div>
          </div>

          {/* Clean Category Tabs & Controls Row */}
          <div className="border-border flex flex-col gap-4 border-t pt-3 md:flex-row md:items-center md:justify-between">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              {CATEGORIES.map((cat) => {
                const isActive = category === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      'cursor-pointer rounded-none border px-3 py-1 font-mono text-xs tracking-wider transition-colors',
                      isActive
                        ? 'border-foreground bg-foreground text-background font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-background/80 border-transparent',
                    )}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>

            {/* Controls Right */}
            <div className="text-muted-foreground flex flex-wrap items-center gap-4 font-mono text-xs">
              {/* Signed Only */}
              <label className="hover:text-foreground flex cursor-pointer items-center gap-1.5 select-none">
                <input
                  type="checkbox"
                  checked={signedOnly}
                  onChange={(e) => setSignedOnly(e.target.checked)}
                  className="accent-primary size-3.5 cursor-pointer rounded-none"
                />
                <span>Verified only</span>
              </label>

              {/* Auto Update */}
              <div className="flex items-center gap-2">
                <Switch
                  id="auto-update-switch"
                  checked={autoUpdateCompatible}
                  onCheckedChange={setAutoUpdateCompatible}
                  className="origin-left scale-75 rounded-none"
                />
                <Label
                  htmlFor="auto-update-switch"
                  className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-normal"
                >
                  Auto-update
                </Label>
              </div>

              {/* Sort Selector */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MarketplaceSortOption)}
                aria-label="Sort extensions"
                className="bg-background border-border text-foreground focus:border-primary cursor-pointer rounded-none border px-2 py-1 text-xs focus:outline-none"
              >
                <option value="popular" className="bg-background text-foreground">
                  Popular
                </option>
                <option value="name" className="bg-background text-foreground">
                  Name
                </option>
                <option value="version" className="bg-background text-foreground">
                  Latest
                </option>
              </select>

              {/* View Switcher */}
              <div className="border-border bg-background flex items-center border">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'cursor-pointer p-1.5 transition-colors',
                    viewMode === 'grid'
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                  title="Grid View"
                >
                  <LayoutGrid className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'cursor-pointer p-1.5 transition-colors',
                    viewMode === 'table'
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                  title="Table View"
                >
                  <Table className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
