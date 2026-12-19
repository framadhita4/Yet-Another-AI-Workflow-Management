import { zodResolver } from '@hookform/resolvers/zod'
import { useGoogleLogin } from '@react-oauth/google'
import { useForm } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { TextField } from '#/components/ui/form/text-input'

import type { LoginFormType } from '../-utils/login.schema'
import { initialLoginForm, loginSchema } from '../-utils/login.schema'

type LoginFormProps = {
  onSubmit: (values: LoginFormType) => Promise<void> | void
  onGoogleAuthCode: (code: string) => Promise<void> | void
  onGoogleError?: () => void
  isGoogleSubmitting?: boolean
  error?: string | null
}

export default function LoginForm({
  onSubmit,
  onGoogleAuthCode,
  onGoogleError,
  isGoogleSubmitting,
  error,
}: LoginFormProps) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormType>({
    defaultValues: initialLoginForm,
    resolver: zodResolver(loginSchema),
  })

  const googleLogin = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: (res) => {
      if (res.code) onGoogleAuthCode(res.code)
    },
    onError: onGoogleError,
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <TextField control={control} name="email" label="Email" type="email" autoComplete="email" />
      <TextField
        control={control}
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
      />

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Button type="submit" className="w-full rounded-none" disabled={isSubmitting}>
        {isSubmitting ? 'Please wait…' : 'Sign in'}
      </Button>

      <div className="flex items-center gap-3 py-2">
        <div className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs">or</span>
        <div className="bg-border h-px flex-1" />
      </div>

      <div className="flex justify-center">
        <Button
          type="button"
          variant="outline"
          className="w-full rounded-none"
          disabled={isGoogleSubmitting ?? false}
          onClick={() => googleLogin()}
        >
          Continue with Google
        </Button>
      </div>
    </form>
  )
}
