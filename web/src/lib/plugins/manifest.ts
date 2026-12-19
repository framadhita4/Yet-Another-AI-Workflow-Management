/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import type { PluginDto, PluginInstallStatus } from '#/lib/types/plugins.type'

export function pluginDisplayName(plugin: PluginDto): string {
  const manifest = plugin.manifest_json
  if (typeof manifest.display_name === 'string' && manifest.display_name) {
    return manifest.display_name
  }
  if (typeof manifest.name === 'string' && manifest.name) {
    return manifest.name
  }
  return plugin.slug
}

export function pluginInstallStatus(plugin: PluginDto): PluginInstallStatus {
  const status = plugin.version_status.install_status || plugin.install_status
  if (
    status === 'ready' ||
    status === 'installing' ||
    status === 'incompatible' ||
    status === 'failed' ||
    status === 'update_available'
  ) {
    return status
  }
  return 'ready'
}

export function pluginNeedsAttention(plugin: PluginDto): boolean {
  const status = pluginInstallStatus(plugin)
  return (
    status === 'incompatible' ||
    status === 'update_available' ||
    plugin.version_status.update_available === true
  )
}

export function pluginVersionLabel(plugin: PluginDto): string {
  const pinned = plugin.pinned_version || plugin.version
  const current = plugin.version_status.catalog_current_version
  if (current && current !== pinned) {
    return `v${pinned} (latest: ${current})`
  }
  return `v${pinned}`
}
