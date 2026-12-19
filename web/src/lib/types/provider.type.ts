export type ProviderTypeDto = {
  slug: string
  display_name: string
  category: string
  description?: string | null
  icon_url?: string | null
}

export type UserProviderCredentialDto = {
  uuid: string
  provider_type_slug: string
  is_active: boolean
  created_at: string
  updated_at?: string | null
  masked_api_key: string
}
