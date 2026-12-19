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
import { ItemCard } from '#/components/ui/item-card'
import type { MarketplacePluginDto } from '#/lib/types/plugins.type'

interface MarketplaceCardProps {
  plugin: MarketplacePluginDto
  isInstalled: boolean
  onInstall: (plugin: MarketplacePluginDto) => Promise<void>
  isInstalling: boolean
  onInspect: (plugin: MarketplacePluginDto) => void
}

const getPluginIcon = (plugin: MarketplacePluginDto) => {
  if (plugin.icon_url) {
    return <img src={plugin.icon_url} alt={plugin.display_name} className="size-6 object-contain" />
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

export function MarketplaceCard({
  plugin,
  isInstalled,
  onInstall,
  isInstalling,
  onInspect,
}: MarketplaceCardProps) {
  return (
    <ItemCard
      onClick={() => onInspect(plugin)}
      icon={getPluginIcon(plugin)}
      title={plugin.display_name}
      subtitle={`${plugin.author || 'Ecosystem'} • ${(plugin.category || 'Extension').toUpperCase()}`}
      badge={
        plugin.is_signed ? (
          <span
            title="Verified Signature"
            className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-500 uppercase"
          >
            <ShieldCheck className="size-3" />
            Verified
          </span>
        ) : null
      }
      description={plugin.description || 'No description provided.'}
      footer={
        <>
          <div className="flex items-center gap-2">
            <span>v{plugin.version}</span>
            {!!plugin.download_count && (
              <>
                <span>•</span>
                <span>{plugin.download_count.toLocaleString()} installs</span>
              </>
            )}
          </div>

          <div>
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
          </div>
        </>
      }
    />
  )
}
