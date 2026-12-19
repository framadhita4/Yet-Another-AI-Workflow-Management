import TAGS from '#/constant'
import type { AppDto } from '#/lib/types/app.type'

export type AppApiDto = {
  uuid: string
  name: string
  description?: string | null
  icon?: string | null
  appType: string
  createdAt: string
  updatedAt?: string | null
  initialWorkflowUuid?: string | null
}

export function normalizeApp(app: AppApiDto): AppDto {
  return {
    uuid: app.uuid,
    name: app.name,
    description: app.description ?? undefined,
    icon: app.icon ?? undefined,
    appType: app.appType,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt ?? undefined,
    initialWorkflowUuid: app.initialWorkflowUuid ?? undefined,
  }
}

export function appsQueryKey(category?: string) {
  return category ? ([TAGS.APPS, category] as const) : ([TAGS.APPS] as const)
}

export function appQueryKey(appId: string) {
  return [TAGS.APPS, appId] as const
}
