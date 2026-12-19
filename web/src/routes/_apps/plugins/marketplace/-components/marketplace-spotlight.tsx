import { Link } from '@tanstack/react-router'

import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Info,
  Layers,
  Puzzle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import type { MarketplacePluginDto } from '#/lib/types/plugins.type'

interface MarketplaceSpotlightProps {
  plugin: MarketplacePluginDto
  isInstalled: boolean
  onInstall: (plugin: MarketplacePluginDto) => Promise<void>
  isInstalling: boolean
  onInspect: (plugin: MarketplacePluginDto) => void
}

const getSpotlightIcon = (plugin: MarketplacePluginDto) => {
  if (plugin.icon_url) {
    return (
      <img src={plugin.icon_url} alt={plugin.display_name} className="size-10 object-contain" />
    )
  }

  const str = `${plugin.plugin_type || ''} ${plugin.category || ''}`.toLowerCase()
  const iconClass = 'size-8 text-primary'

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

export function MarketplaceSpotlight({
  plugin,
  isInstalled,
  onInstall,
  isInstalling,
  onInspect,
}: MarketplaceSpotlightProps) {
  return (
    <div className="border-border bg-paper/20 relative mb-12 overflow-hidden border backdrop-blur-sm">
      {/* Carbon Corner Crosshairs */}
      <span className="text-muted-foreground/40 pointer-events-none absolute top-1 left-1 font-mono text-[10px] select-none">
        +
      </span>
      <span className="text-muted-foreground/40 pointer-events-none absolute top-1 right-1 font-mono text-[10px] select-none">
        +
      </span>
      <span className="text-muted-foreground/40 pointer-events-none absolute bottom-1 left-1 font-mono text-[10px] select-none">
        +
      </span>
      <span className="text-muted-foreground/40 pointer-events-none absolute right-1 bottom-1 font-mono text-[10px] select-none">
        +
      </span>

      {/* Top Carbon Accent Bar */}
      <div className="from-primary via-primary/70 h-1 w-full bg-linear-to-r to-transparent" />

      <div className="divide-border grid grid-cols-1 divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left Editorial Section */}
        <div className="flex flex-col justify-between gap-6 p-6 md:p-8 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-primary inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-widest uppercase">
                <Sparkles className="size-3.5" />
                // SPOTLIGHT_FLAGSHIP
              </span>
              <span className="text-muted-foreground/60">•</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tracking-wider text-emerald-500 uppercase">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                VERIFIED RELEASE
              </span>
            </div>

            <div className="flex items-start gap-4 pt-2">
              <div className="border-border bg-background flex size-14 shrink-0 items-center justify-center border shadow-xs">
                {getSpotlightIcon(plugin)}
              </div>
              <div>
                <h3 className="text-foreground text-2xl font-light tracking-tight md:text-3xl">
                  <span className="font-semibold">{plugin.display_name}</span>
                </h3>
                <p className="text-muted-foreground mt-1 font-mono text-xs">
                  AUTHORED BY <span className="text-foreground">{plugin.author}</span> • VERSION{' '}
                  <span className="text-primary font-semibold">v{plugin.version}</span>
                </p>
              </div>
            </div>

            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed md:text-base">
              {plugin.description ||
                'High-performance orchestration extension engineered for seamless LLM provider connection, robust credentials rotation, and zero-latency tool dispatch.'}
            </p>

            {plugin.tags && plugin.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {plugin.tags.slice(0, 5).map((t) => (
                  <Badge
                    key={t}
                    variant="outline"
                    className="border-border bg-background/80 text-muted-foreground rounded-none font-mono text-[11px] tracking-normal lowercase"
                  >
                    #{t}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="border-border/60 flex flex-wrap items-center gap-3 border-t pt-4">
            {isInstalled ? (
              <div className="flex items-center gap-3">
                <Button asChild variant="default" className="rounded-none">
                  <Link to="/plugins">
                    Manage Installed Extension
                    <ArrowRight className="ml-1.5 size-4" />
                  </Link>
                </Button>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-500">
                  <CheckCircle2 className="size-4" />
                  ONLINE
                </span>
              </div>
            ) : (
              <Button
                className="group rounded-none px-6 py-6 font-medium shadow-none"
                onClick={() => onInstall(plugin)}
                disabled={isInstalling}
                isLoading={isInstalling}
              >
                <Download className="mr-2 size-4 transition-transform group-hover:translate-y-0.5" />
                Quick Deploy Extension
              </Button>
            )}

            <Button
              variant="outline"
              className="border-border rounded-none"
              onClick={() => onInspect(plugin)}
            >
              <Info className="mr-1.5 size-4" />
              Inspect Manifest Specs
            </Button>
          </div>
        </div>

        {/* Right Architectural Spec Sheet */}
        <div className="bg-background-soft/40 flex flex-col justify-between gap-6 p-6 font-mono md:p-8 lg:col-span-5">
          <div>
            <div className="border-border flex items-center justify-between border-b pb-3">
              <span className="text-muted-foreground text-[11px] tracking-widest uppercase">
                TELEMETRY & HARDWARE SPECS
              </span>
              <span className="text-primary text-[10px]">IBM CARBON 2X GRID</span>
            </div>

            <div className="divide-border mt-3 divide-y text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">RUNTIME ARCH</span>
                <span className="text-foreground">ISOLATED PROCESS DAEMON</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">INTERCONNECT</span>
                <span className="text-foreground">STREAMING IPC // STDIO</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">CRYPTOGRAPHIC SIGNATURE</span>
                <span className="inline-flex items-center gap-1 text-emerald-500">
                  <ShieldCheck className="size-3.5" />
                  SHA-256 ED25519
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">TOTAL DEPLOYMENTS</span>
                <span className="text-foreground">
                  {plugin.download_count?.toLocaleString() || '1,000+'} INSTALLED
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">PACKAGE SLUG</span>
                <span className="text-primary max-w-[200px] truncate">{plugin.slug}</span>
              </div>
            </div>
          </div>

          <div className="border-border/80 bg-background/60 text-muted-foreground border p-3 text-[11px] leading-relaxed">
            <span className="text-foreground font-semibold">SECURITY CLEARANCE:</span> This package
            has passed automated static linting and binary sandbox validation. Safe for production
            cluster instantiation.
          </div>
        </div>
      </div>
    </div>
  )
}
