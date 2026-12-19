import TAGS from '#/constant'

/** Stable cache key for plugin list queries (params are part of the key). */
export function listPluginsQueryKey(params?: Record<string, unknown>) {
  const normalized = normalizeListPluginsParams(params)
  return [TAGS.PLUGINS, 'list', normalized] as const
}

function normalizeListPluginsParams(params?: Record<string, unknown>): Record<string, string> {
  if (!params) return {}

  return Object.keys(params)
    .sort()
    .reduce<Record<string, string>>((acc, key) => {
      const value = params[key]
      if (value === undefined || value === null) return acc
      acc[key] = String(value)
      return acc
    }, {})
}

export function buildPluginsListUrl(params?: Record<string, unknown>): string {
  const search = new URLSearchParams(normalizeListPluginsParams(params))
  const query = search.toString()
  return query ? `/api/plugins?${query}` : '/api/plugins'
}
