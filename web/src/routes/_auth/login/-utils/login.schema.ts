import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
})

export type LoginFormType = z.infer<typeof loginSchema>

export const initialLoginForm: LoginFormType = {
  email: '',
  password: '',
}
