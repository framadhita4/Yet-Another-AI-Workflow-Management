export type AppDto = {
  uuid: string
  name: string
  description?: string
  icon?: string
  appType: string
  createdAt: string
  updatedAt?: string
  initialWorkflowUuid?: string
}

export type CreateAppInput = {
  name: string
  description?: string
  icon?: string
}

export type UpdateAppInput = {
  appId: string
  name?: string
  description?: string | null
  icon?: string | null
}
