import { useState } from 'react'

import _ from 'lodash'

import { Button } from '#/components/ui/button'
import { Sheet, SheetContent, SheetHeader } from '#/components/ui/layout/sheet'
import { Typography } from '#/components/ui/typography'
import { pluginDisplayName, pluginInstallStatus, pluginVersionLabel } from '#/lib/plugins/manifest'
import type { ToolDto } from '#/lib/types/plugins.type'
import { cn } from '#/lib/utils'
import useDisablePlugin from '#/services/plugins/useDisablePlugin'
import useEnablePlugin from '#/services/plugins/useEnablePlugin'
import useGetPlugin from '#/services/plugins/useGetPlugin'
import useListPluginCredentials from '#/services/plugins/useListPluginCredentials'

import { ModelProviderSection } from './model-provider-section'
import { PluginVersionBanner } from './plugin-version-banner'
import { ToolDetail } from './tool-detail'
import { ToolPluginSection } from './tool-plugin-section'
import { WebhookSection } from './webhook-section'

interface PluginDrawerProps {
  pluginSlug: string | null
  onClose: () => void
}

function PluginDrawerContent({ pluginSlug }: { pluginSlug: string }) {
  const { data: plugin, isLoading } = useGetPlugin(pluginSlug)
  const { data: creds } = useListPluginCredentials(pluginSlug)
  const [selectedTool, setSelectedTool] = useState<ToolDto | null>(null)

  const en = useEnablePlugin()
  const dis = useDisablePlugin()

  const isModelProvider = plugin?.plugin_type === 'model_provider'
  const isTool = plugin?.plugin_type === 'tool'
  const isEndpoint = plugin?.plugin_type === 'endpoint'

  const cred = (creds ?? []).find((c) => c.credential_name === 'api_key')

  if (isLoading || !plugin) {
    return <p className="p-6 text-sm text-(--sea-ink-soft)">Loading…</p>
  }

  if (selectedTool) {
    return <ToolDetail tool={selectedTool} onBack={() => setSelectedTool(null)} />
  }

  const manifest = plugin.manifest_json
  const title = pluginDisplayName(plugin)
  const isIncompatible = pluginInstallStatus(plugin) === 'incompatible'

  const tools = (manifest.tools ?? []) as Array<ToolDto>
  const description = typeof manifest.description === 'string' ? manifest.description : undefined

  return (
    <>
      <SheetHeader className="border-0">
        <Typography variant="caption" className="mb-2">
          {plugin.slug} · {_.upperCase(plugin.plugin_type)} · {pluginVersionLabel(plugin)} ·{' '}
          {plugin.signature_status}
        </Typography>
        <div className="flex w-full justify-between gap-2">
          <Typography variant="h6">{title}</Typography>

          <div>
            <Button
              size="xs"
              variant={plugin.is_enabled ? 'default' : 'outline'}
              color="primary"
              disabled={isIncompatible || en.isPending || dis.isPending}
              onClick={() => en.mutate(plugin.slug)}
              className={cn('border-primary! border border-r-0 transition duration-200')}
            >
              {en.isPending ? 'Enabling…' : 'Enable'}
            </Button>
            <Button
              size="xs"
              variant={plugin.is_enabled ? 'outline' : 'default'}
              color="secondary"
              disabled={dis.isPending || en.isPending}
              onClick={() => dis.mutate(plugin.slug)}
              className={cn('border-secondary border border-l-0 transition duration-200')}
            >
              {dis.isPending ? 'Disabling…' : 'Disable'}
            </Button>
          </div>
        </div>

        {description && (
          <Typography className="mt-6" variant="caption">
            {description}
          </Typography>
        )}
      </SheetHeader>

      <div className="flex flex-col gap-5 overflow-y-auto p-6 pt-0">
        <PluginVersionBanner plugin={plugin} />

        {isModelProvider && (
          <ModelProviderSection pluginSlug={plugin.slug} cred={cred} plugin={plugin} />
        )}

        {isTool && <ToolPluginSection tools={tools} onSelectTool={setSelectedTool} />}

        {(isEndpoint || !!manifest.webhooks) && <WebhookSection pluginSlug={plugin.slug} />}
      </div>
    </>
  )
}

function PluginDrawer({ pluginSlug, onClose }: PluginDrawerProps) {
  return (
    <Sheet open={pluginSlug !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex flex-col gap-0 p-0">
        {pluginSlug && <PluginDrawerContent pluginSlug={pluginSlug} />}
      </SheetContent>
    </Sheet>
  )
}

export default PluginDrawer
