export type PluginInstallStatus =
  | 'ready'
  | 'installing'
  | 'incompatible'
  | 'failed'
  | 'update_available'

export type PluginAutoUpdateMode = 'off' | 'compatible'

export type PluginVersionStatusDto = {
  pinned_version: string
  catalog_current_version: string | null
  update_available: boolean
  install_status: PluginInstallStatus
  auto_update_mode: PluginAutoUpdateMode
  last_checked_at: string | null
  last_error: string | null
}

export type PluginDto = {
  uuid: string
  slug: string
  version: string
  pinned_version: string
  manifest_json: Record<string, unknown>
  plugin_type: string
  category: string
  is_signed: boolean
  signature_status: string
  is_enabled: boolean
  install_source: string
  install_status: string
  auto_update_mode: string
  installed_by: string
  installed_at: string
  created_at: string
  version_status: PluginVersionStatusDto
}

export type PluginCredentialDto = {
  uuid: string
  plugin_uuid: string
  credential_name: string
  masked_value: string
  created_at: string
  updated_at?: string | null
}

export type PluginModelDto = {
  id: string
  name: string
  category: string
  tags: Array<string>
}

export type MarketplacePluginDto = {
  slug: string
  name: string
  display_name: string
  description?: string | null
  author: string
  version: string
  plugin_type: string
  category: string
  icon_url?: string | null
  is_signed: boolean
  download_count: number
  tags: Array<string>
}

export type InstallMarketplaceInput = {
  slug: string
  version?: string
  auto_update_mode?: PluginAutoUpdateMode
  force?: boolean
}

export type UpgradePluginInput = {
  slug: string
  version?: string
  force?: boolean
}

export type ToolParameterDto = {
  name: string
  type: string
  required?: boolean
  options?: Array<string>
  default?: unknown
}

export type ToolOutputDto = {
  type: string
}

export type ToolDto = {
  name: string
  label: string | Record<string, string>
  description: string | Record<string, string>
  parameters?: Array<ToolParameterDto>
  output?: ToolOutputDto
}
