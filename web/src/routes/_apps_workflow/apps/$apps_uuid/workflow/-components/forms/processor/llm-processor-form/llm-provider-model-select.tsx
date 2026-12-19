import { useEffect, useMemo, useState } from 'react'

import { AlertTriangleIcon } from 'lucide-react'

import { AutoComplete } from '#/components/ui/form/autocomplete'
import { Typography } from '#/components/ui/typography'
import {
  pluginDisplayName,
  pluginInstallStatus,
  pluginNeedsAttention,
} from '#/lib/plugins/manifest'
import type { PluginDto } from '#/lib/types/plugins.type'
import useListPluginModels from '#/services/plugins/useListPluginModels'
import useListPlugins from '#/services/plugins/useListPlugins'

interface LlmProviderModelSelectProps {
  provider: string
  model: string
  category?: string
  onProviderChange: (provider: string) => void
  onModelChange: (model: string) => void
}

export function LlmProviderModelSelect({
  provider,
  model,
  category = 'chat',
  onProviderChange,
  onModelChange,
}: LlmProviderModelSelectProps) {
  const { data: allProviders } = useListPlugins({ plugin_type: 'model_provider', enabled: true })

  const providers = useMemo(
    () => (allProviders ?? []).filter((p) => pluginInstallStatus(p) !== 'incompatible'),
    [allProviders],
  )

  const selectedPlugin = providers.find((p) => p.slug === provider)

  const { data: models, isLoading: modelsLoading } = useListPluginModels(provider || undefined, {
    category,
  })

  const [modelResetNotice, setModelResetNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!models || models.length === 0) {
      setModelResetNotice(null)
      return
    }
    const found = models.find((m) => m.id === model)
    if (!found) {
      const nextId = models[0]?.id ?? ''
      if (nextId) {
        setModelResetNotice(
          `Model "${model || '(empty)'}" is no longer in the catalog; reset to ${models[0]?.name ?? nextId}.`,
        )
        onModelChange(nextId)
      }
    } else {
      setModelResetNotice(null)
    }
  }, [models, model, onModelChange])

  const providerLabel = (p: PluginDto): string => {
    const name = pluginDisplayName(p)
    if (pluginNeedsAttention(p)) {
      return `${name} ⚠`
    }
    return name
  }

  return (
    <>
      {selectedPlugin && pluginNeedsAttention(selectedPlugin) && (
        <Typography variant="caption" className="text-(--warning)">
          <AlertTriangleIcon className="mr-1 inline size-3.5 align-text-bottom" />
          {pluginInstallStatus(selectedPlugin) === 'update_available'
            ? `Update available (v${selectedPlugin.version_status.catalog_current_version ?? 'newer'}). Models may differ after upgrade.`
            : 'This provider needs attention in Plugins settings.'}
        </Typography>
      )}

      <div className="flex flex-col gap-1.5">
        <AutoComplete
          label="Provider"
          value={provider}
          onChange={(value) => {
            setModelResetNotice(null)
            onProviderChange(value)
          }}
          options={providers.map((d) => ({
            label: providerLabel(d),
            value: d.slug,
          }))}
        />
      </div>

      {modelResetNotice ? (
        <Typography variant="caption" className="text-(--sea-ink-soft)">
          {modelResetNotice}
        </Typography>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <AutoComplete
          label="Model"
          value={model}
          onChange={onModelChange}
          disabled={!provider || modelsLoading || !models || models.length === 0}
          options={(models ?? []).map((m) => ({
            label: m.name !== m.id ? `${m.name} (${m.id})` : m.id,
            value: m.id,
            tags: m.tags,
          }))}
        />
      </div>
    </>
  )
}
