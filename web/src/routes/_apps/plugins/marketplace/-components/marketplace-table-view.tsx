import { Link } from '@tanstack/react-router'

import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Layers,
  Puzzle,
  ShieldCheck,
} from 'lucide-react'

import { Button } from '#/components/ui/button'
import type { MarketplacePluginDto } from '#/lib/types/plugins.type'

interface MarketplaceTableViewProps {
  plugins: Array<MarketplacePluginDto>
  installedSlugs: Set<string>
  onInstall: (plugin: MarketplacePluginDto) => Promise<void>
  installingSlug: string | null
  onInspect: (plugin: MarketplacePluginDto) => void
}

const getTableIcon = (plugin: MarketplacePluginDto) => {
  if (plugin.icon_url) {
    return <img src={plugin.icon_url} alt={plugin.display_name} className="size-4 object-contain" />
  }

  const str = `${plugin.plugin_type || ''} ${plugin.category || ''}`.toLowerCase()
  const iconClass = 'size-4 text-foreground'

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

export function MarketplaceTableView({
  plugins,
  installedSlugs,
  onInstall,
  installingSlug,
  onInspect,
}: MarketplaceTableViewProps) {
  return (
    <div className="border-border bg-background overflow-x-auto border">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-border bg-paper/20 text-muted-foreground border-b font-mono text-[11px] tracking-wider uppercase">
            <th className="px-4 py-2.5">Extension</th>
            <th className="px-4 py-2.5">Category</th>
            <th className="px-4 py-2.5">Version</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5 text-right">Installs</th>
            <th className="w-32 px-4 py-2.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y text-xs">
          {plugins.map((plugin) => {
            const isInstalled = installedSlugs.has(plugin.slug)
            const isInstalling = installingSlug === plugin.slug

            return (
              <tr
                key={plugin.slug}
                onClick={() => onInspect(plugin)}
                className="hover:bg-paper/20 group cursor-pointer transition-colors"
              >
                {/* Name & Icon */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="border-border bg-paper/40 flex size-7 shrink-0 items-center justify-center border">
                      {getTableIcon(plugin)}
                    </div>
                    <div>
                      <div className="text-foreground group-hover:text-primary font-medium transition-colors">
                        {plugin.display_name}
                      </div>
                      <div className="text-muted-foreground font-mono text-[11px]">
                        {plugin.slug}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td className="text-muted-foreground px-4 py-3 font-mono text-[11px] uppercase">
                  {plugin.category || 'Extension'}
                </td>

                {/* Version */}
                <td className="text-muted-foreground px-4 py-3 font-mono">v{plugin.version}</td>

                {/* Status / Signature */}
                <td className="px-4 py-3 font-mono text-[11px]">
                  {plugin.is_signed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500">
                      <ShieldCheck className="size-3" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Community</span>
                  )}
                </td>

                {/* Installs */}
                <td className="text-muted-foreground px-4 py-3 text-right font-mono">
                  {plugin.download_count.toLocaleString() || '0'}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  {isInstalled ? (
                    <Button
                      asChild
                      variant="ghost"
                      size="xs"
                      className="h-7 rounded-none px-2 font-mono text-[11px] text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
                    >
                      <Link to="/plugins">
                        <CheckCircle2 className="mr-1 size-3" />
                        Active
                        <ArrowRight className="ml-1 size-3" />
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      className="border-border hover:bg-foreground hover:text-background h-7 rounded-none px-2.5 font-mono text-[11px] transition-colors"
                      disabled={isInstalling}
                      isLoading={isInstalling}
                      onClick={() => onInstall(plugin)}
                    >
                      <Download className="mr-1 size-3" />
                      Install
                    </Button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
