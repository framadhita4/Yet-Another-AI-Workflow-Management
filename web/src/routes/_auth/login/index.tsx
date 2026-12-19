import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { Card } from '#/components/ui/layout/card'
import useLoginWithEmail from '#/services/auth/useLoginWithEmail'
import useLoginWithGoogle from '#/services/auth/useLoginWithGoogle'

import LoginForm from './-components/LoginForm'

export const Route = createFileRoute('/_auth/login/')({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { redirect: redirectTo } = Route.useSearch()

  const { mutate: loginWithEmail } = useLoginWithEmail({
    onSuccess: () => {
      navigate({ to: redirectTo ?? '/management' })
    },
  })
  const { mutate: loginWithGoogle, isPending: isGoogleSubmitting } = useLoginWithGoogle({
    onSuccess: () => {
      navigate({ to: redirectTo ?? '/management' })
    },
  })

  return (
    <main className="page-wrap px-4 py-12">
      <Card className="mx-auto max-w-md p-6 sm:p-8">
        <h1 className="mb-1 text-xl font-semibold">Sign in</h1>
        <p className="mb-6 text-sm">Use your email and password to access management.</p>

        <LoginForm
          onSubmit={loginWithEmail}
          onGoogleAuthCode={(code: string) => loginWithGoogle({ code })}
          onGoogleError={() => {}}
          isGoogleSubmitting={isGoogleSubmitting}
          error={null}
        />
      </Card>
    </main>
  )
}
