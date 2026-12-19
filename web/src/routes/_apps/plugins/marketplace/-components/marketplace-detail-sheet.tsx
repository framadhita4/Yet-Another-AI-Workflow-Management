import { useState } from 'react'

import { Link } from '@tanstack/react-router'

import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Download,
  Layers,
  Puzzle,
} from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/layout/sheet'
import type { MarketplacePluginDto } from '#/lib/types/plugins.type'

interface MarketplaceDetailSheetProps {
  plugin: MarketplacePluginDto | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isInstalled: boolean
  autoUpdateCompatible: boolean
  onInstall: (plugin: MarketplacePluginDto) => Promise<void>
  isInstalling: boolean
}

const getCategoryIcon = (plugin: MarketplacePluginDto) => {
  if (plugin.icon_url) {
    return <img src={plugin.icon_url} alt={plugin.display_name} className="size-6 object-contain" />
  }

  const str = `${plugin.plugin_type || ''} ${plugin.category || ''}`.toLowerCase()
  const iconClass = 'size-5 text-foreground'

  if (str.includes('llm') || str.includes('ai') || str.includes('model')) {
    return <Bot className={iconClass} />
  }
  if (str.includes('db') || str.includes('storage') || str.includes('database')) {
    return <Database className={iconClass} />
  }
  if (str.includes('compute') || str.includes('process')) {
    return <Cpu className={iconClass} />
  }
  if (str.includes('integration') || str.includes('app')) {
    return <Layers className={iconClass} />
  }
  return <Puzzle className={iconClass} />
}

export function MarketplaceDetailSheet({
  plugin,
  open,
  onOpenChange,
  isInstalled,
  autoUpdateCompatible,
  onInstall,
  isInstalling,
}: MarketplaceDetailSheetProps) {
  const [copied, setCopied] = useState(false)

  if (!plugin) return null

  const handleCopySlug = async () => {
    try {
      await navigator.clipboard.writeText(plugin.slug)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-lg">
        {/* Header */}
        <SheetHeader className="border-border border-b p-6">
          <div className="flex items-start gap-3.5">
            <div className="border-border bg-paper/30 flex size-10 shrink-0 items-center justify-center border">
              {getCategoryIcon(plugin)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <SheetTitle className="text-foreground text-lg font-medium">
                  {plugin.display_name}
                </SheetTitle>
              </div>
              <SheetDescription className="text-muted-foreground mt-0.5 font-mono text-xs">
                {plugin.author || 'Ecosystem'} • v{plugin.version}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Body Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Overview */}
          <div>
            <h4 className="text-muted-foreground font-mono text-xs uppercase">Description</h4>
            <p className="text-foreground/90 mt-2 text-sm leading-relaxed">
              {plugin.description || 'No description available for this extension.'}
            </p>
          </div>

          {/* Specifications */}
          <div>
            <h4 className="text-muted-foreground font-mono text-xs uppercase">Specifications</h4>
            <div className="divide-border border-border mt-2 divide-y border font-mono text-xs">
              <div className="flex items-center justify-between p-2.5">
                <span className="text-muted-foreground">Identifier</span>
                <button
                  type="button"
                  onClick={handleCopySlug}
                  className="text-foreground hover:text-primary inline-flex cursor-pointer items-center gap-1.5 transition-colors"
                >
                  <span>{plugin.slug}</span>
                  {copied ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3 opacity-60" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between p-2.5">
                <span className="text-muted-foreground">Category</span>
                <span className="text-foreground uppercase">{plugin.category || 'Extension'}</span>
              </div>

              <div className="flex items-center justify-between p-2.5">
                <span className="text-muted-foreground">Installs</span>
                <span className="text-foreground">
                  {plugin.download_count.toLocaleString() || '0'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5">
                <span className="text-muted-foreground">Signature</span>
                <span className={plugin.is_signed ? 'text-emerald-500' : 'text-muted-foreground'}>
                  {plugin.is_signed ? 'Verified' : 'Community'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5">
                <span className="text-muted-foreground">Update Mode</span>
                <span className="text-foreground">
                  {autoUpdateCompatible ? 'Compatible' : 'Manual'}
                </span>
              </div>
            </div>
          </div>

          {/* Tags */}
          {plugin.tags.length > 0 && (
            <div>
              <h4 className="text-muted-foreground font-mono text-xs uppercase">Tags</h4>
              <div className="mt-2 flex flex-wrap gap-1">
                {plugin.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="border-border bg-paper/20 text-muted-foreground rounded-none font-mono text-[11px]"
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-border border-t">
          {isInstalled ? (
            <div className="flex items-center justify-between gap-4">
              {/* <span className="flex items-center gap-1.5 font-mono text-xs text-emerald-500">
                <CheckCircle2 className="size-3.5" />
                Active on system
              </span> */}
              <Button
                asChild
                variant="outline"
                size="xl"
                className="border-border w-full rounded-none"
              >
                <Link to="/plugins">
                  Manage
                  <ArrowRight className="ml-1.5 size-3.5" />
                </Link>
              </Button>
            </div>
          ) : (
            <Button
              className="w-full rounded-none font-medium"
              onClick={() => onInstall(plugin)}
              disabled={isInstalling}
              isLoading={isInstalling}
              size="xl"
            >
              Install Extension
              <Download className="mr-2 size-4" />
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
