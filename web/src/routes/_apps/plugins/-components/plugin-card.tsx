import _ from 'lodash'
import { Bot, Cpu, Database, Layers, Puzzle } from 'lucide-react'

import { Badge } from '#/components/ui/badge'
import { ItemCard } from '#/components/ui/item-card'
import {
  pluginDisplayName,
  pluginInstallStatus,
  pluginNeedsAttention,
  pluginVersionLabel,
} from '#/lib/plugins/manifest'
import type { PluginDto } from '#/lib/types/plugins.type'

interface PluginCardProps {
  plugin: PluginDto
  onOpen: () => void
}

function statusBadge(plugin: PluginDto) {
  const status = pluginInstallStatus(plugin)
  if (status === 'incompatible') {
    return (
      <Badge variant="destructive" className="rounded-none text-xs">
        Incompatible
      </Badge>
    )
  }
  if (status === 'update_available' || plugin.version_status.update_available) {
    return (
      <Badge variant="outline" className="rounded-none text-xs">
        Update available
      </Badge>
    )
  }
  if (status === 'failed') {
    return (
      <Badge variant="destructive" className="rounded-none text-xs">
        Failed
      </Badge>
    )
  }
  return null
}

const getCategoryIcon = (category: string) => {
  const cat = (category || '').toLowerCase()
  const iconClass = 'size-4 text-foreground'

  if (cat.includes('llm') || cat.includes('ai') || cat.includes('model')) {
    return <Bot className={iconClass} />
  }
  if (cat.includes('db') || cat.includes('storage') || cat.includes('database')) {
    return <Database className={iconClass} />
  }
  if (cat.includes('compute') || cat.includes('process')) {
    return <Cpu className={iconClass} />
  }
  if (cat.includes('integration') || cat.includes('app')) {
    return <Layers className={iconClass} />
  }
  return <Puzzle className={iconClass} />
}

function PluginCard({ plugin, onOpen }: PluginCardProps) {
  const manifest = plugin.manifest_json
  const description = typeof manifest.description === 'string' ? manifest.description : undefined

  return (
    <ItemCard
      onClick={onOpen}
      icon={getCategoryIcon(plugin.category)}
      title={pluginDisplayName(plugin)}
      subtitle={`${pluginVersionLabel(plugin)} • ${_.upperCase(plugin.category)}`}
      badge={pluginNeedsAttention(plugin) ? statusBadge(plugin) : null}
      description={description}
    />
  )
}

export default PluginCard
