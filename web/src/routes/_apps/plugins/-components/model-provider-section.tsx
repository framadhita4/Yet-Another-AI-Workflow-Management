import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import Separator from '#/components/ui/layout/separator'
import { Spinner } from '#/components/ui/spinner'
import { Typography } from '#/components/ui/typography'
import { FetchHelperError } from '#/lib/fetch-helper'
import { pluginInstallStatus } from '#/lib/plugins/manifest'
import type { PluginCredentialDto, PluginDto } from '#/lib/types/plugins.type'
import useDeletePluginCredential from '#/services/plugins/useDeletePluginCredential'
import useListPluginModels from '#/services/plugins/useListPluginModels'
import useUpgradePlugin from '#/services/plugins/useUpgradePlugin'
import useUpsertPluginCredential from '#/services/plugins/useUpsertPluginCredential'

interface ModelProviderSectionProps {
  pluginSlug: string
  cred: PluginCredentialDto | undefined
  plugin: PluginDto
}

export function ModelProviderSection({ pluginSlug, cred, plugin }: ModelProviderSectionProps) {
  const [apiKey, setApiKey] = useState('')

  const upsert = useUpsertPluginCredential({
    onSuccess: () => setApiKey(''),
  })
  const del = useDeletePluginCredential()
  const upgrade = useUpgradePlugin()

  const isIncompatible = pluginInstallStatus(plugin) === 'incompatible'

  const {
    data: models,
    isLoading: modelsLoading,
    error: modelsError,
  } = useListPluginModels(isIncompatible ? undefined : pluginSlug)

  const handleSaveApiKey = (e?: React.FormEvent) => {
    e?.preventDefault()
    const trimmed = apiKey.trim()
    if (!trimmed || upsert.isPending) return

    upsert.mutate({
      pluginSlug,
      credentialName: 'api_key',
      value: trimmed,
    })
  }

  const handleRemoveApiKey = () => {
    if (del.isPending) return
    del.mutate({ pluginSlug, credentialName: 'api_key' })
  }

  const handleUpgrade = () => {
    if (upgrade.isPending) return
    upgrade.mutate({
      slug: pluginSlug,
      version: plugin.version_status.catalog_current_version ?? undefined,
    })
  }

  return (
    <>
      <div className="flex flex-col">
        <Typography variant="body1">API key</Typography>
        {cred ? (
          <Typography variant="caption">Current: {cred.masked_value}</Typography>
        ) : (
          <Typography variant="caption">No key stored yet.</Typography>
        )}

        <form onSubmit={handleSaveApiKey} className="flex flex-col">
          <Input
            type="password"
            autoComplete="off"
            className="mt-2 mb-4 flex-1"
            placeholder="Paste API key"
            value={apiKey}
            disabled={upsert.isPending}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <div className="flex gap-px">
            <Button
              type="submit"
              disabled={upsert.isPending || !apiKey.trim()}
              className="w-28 rounded-none"
            >
              {upsert.isPending ? 'Saving…' : 'Save'}
            </Button>
            {cred && (
              <Button
                type="button"
                variant="ghost"
                color="destructive"
                className="w-28 rounded-none"
                disabled={del.isPending || upsert.isPending}
                onClick={handleRemoveApiKey}
              >
                {del.isPending ? 'Removing…' : 'Remove'}
              </Button>
            )}
          </div>
        </form>
      </div>

      <Separator />
      <div className="flex flex-1 flex-col overflow-y-auto">
        <Typography>Available models</Typography>
        {isIncompatible && (
          <div className="mt-2 flex flex-col gap-2">
            <Typography variant="caption" color="destructive">
              Models cannot be loaded until the plugin version is compatible with this system.
            </Typography>
            <Button
              size="sm"
              className="w-fit rounded-none"
              disabled={upgrade.isPending}
              onClick={handleUpgrade}
            >
              {upgrade.isPending ? 'Upgrading…' : 'Upgrade plugin'}
            </Button>
          </div>
        )}

        {!isIncompatible && modelsLoading && (
          <Spinner size="sm" color="primary" label="Loading models…" className="mt-2" />
        )}

        {!isIncompatible && modelsError && (
          <Typography variant="caption" color="destructive">
            Could not load models.{' '}
            {modelsError instanceof FetchHelperError ? modelsError.message : 'Try again later.'}
          </Typography>
        )}

        {!isIncompatible && models && models.length > 0 && (
          <div className="mt-2 flex flex-col gap-1">
            {models.map((m) => (
              <div
                key={m.id}
                className="hover:bg-muted flex flex-col gap-1 rounded-none px-2 py-1.5"
              >
                <div className="flex justify-between gap-2">
                  <Typography variant="body2" className="text-left">
                    {m.name}
                  </Typography>
                  <Typography variant="caption" className="text-muted-foreground shrink-0">
                    {m.category}
                  </Typography>
                </div>
                <Typography variant="caption" className="text-muted-foreground">
                  {m.id}
                </Typography>
                {m.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {m.tags.map((tag) => (
                      <span
                        key={tag}
                        className="bg-muted text-muted-foreground inline-flex rounded-none px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
