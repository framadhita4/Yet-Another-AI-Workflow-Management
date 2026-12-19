import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Spinner } from '#/components/ui/spinner'
import { pluginInstallStatus } from '#/lib/plugins/manifest'
import type { PluginDto } from '#/lib/types/plugins.type'
import useUpgradePlugin from '#/services/plugins/useUpgradePlugin'

interface PluginVersionBannerProps {
  plugin: PluginDto
}

export function PluginVersionBanner({ plugin }: PluginVersionBannerProps) {
  const upgrade = useUpgradePlugin()
  const status = pluginInstallStatus(plugin)
  const vs = plugin.version_status

  const handleUpgrade = () => {
    void upgrade.mutateAsync({
      slug: plugin.slug,
      version: vs.catalog_current_version ?? undefined,
    })
  }

  if (status === 'installing') {
    return (
      <Alert variant="info">
        <AlertTitle>Installing</AlertTitle>
        <AlertDescription className="flex items-center gap-2">
          <Spinner className="size-4" />
          Plugin installation is in progress.
        </AlertDescription>
      </Alert>
    )
  }

  if (status === 'failed') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Installation failed</AlertTitle>
        <AlertDescription>
          {vs.last_error ?? 'An error occurred during installation or upgrade.'}
        </AlertDescription>
      </Alert>
    )
  }

  if (status === 'incompatible') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Incompatible version</AlertTitle>
        <AlertDescription className="flex flex-col gap-3">
          <p>
            Pinned v{vs.pinned_version} is not compatible with this system.
            {vs.catalog_current_version
              ? ` Upgrade to v${vs.catalog_current_version} to continue.`
              : null}
          </p>
          <Button
            size="sm"
            className="w-fit rounded-none"
            disabled={upgrade.isPending}
            onClick={handleUpgrade}
          >
            {upgrade.isPending ? 'Upgrading…' : 'Upgrade to compatible version'}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (status === 'update_available' || vs.update_available) {
    return (
      <Alert variant="warning">
        <AlertTitle>Update available</AlertTitle>
        <AlertDescription className="flex flex-col gap-3">
          <p>
            Installed v{vs.pinned_version}
            {vs.catalog_current_version ? ` · catalog latest v${vs.catalog_current_version}` : null}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="w-fit rounded-none"
            disabled={upgrade.isPending}
            onClick={handleUpgrade}
          >
            {upgrade.isPending ? 'Updating…' : 'Update to latest'}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return null
}
