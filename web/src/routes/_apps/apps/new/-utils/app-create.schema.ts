import { z } from 'zod'

export const appCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  description: z.string().trim().optional(),
  icon: z.string().trim().optional(),
})

export type AppCreateFormType = z.infer<typeof appCreateSchema>
