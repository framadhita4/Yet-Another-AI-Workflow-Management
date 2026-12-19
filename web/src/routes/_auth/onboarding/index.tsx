import { useMemo, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'

import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useForm } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { TextField } from '#/components/ui/form/text-input'
import { Card } from '#/components/ui/layout/card'
import TAGS from '#/constant'
import { getBrowserAuthToken } from '#/lib/auth-cookie'
import { fetchHelper, FetchHelperError } from '#/lib/fetch-helper'
import type { AuthUserDto } from '#/lib/types/auth.type'
import useGetUserInfo from '#/services/auth/useGetUserInfo'

export const Route = createFileRoute('/_auth/onboarding/')({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  beforeLoad: () => {
    const token = getBrowserAuthToken()
    if (!token) {
      throw redirect({ to: '/login', search: { redirect: window.location.pathname } })
    }
  },
  component: RouteComponent,
})

const usernameSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_.-]+$/),
})

type UsernameForm = z.infer<typeof usernameSchema>

function RouteComponent() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { redirect: redirectTo } = Route.useSearch()
  const token = useMemo(() => getBrowserAuthToken(), [])

  const [error, setError] = useState<string | null>(null)

  const { data: userInfo, isLoading } = useGetUserInfo()

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<UsernameForm>({
    resolver: zodResolver(usernameSchema),
    values: { username: userInfo?.username ?? '' },
    defaultValues: { username: userInfo?.username ?? '' },
    shouldUnregister: true,
  })

  async function onSubmit(values: UsernameForm) {
    if (!token) return
    setError(null)
    try {
      await fetchHelper<AuthUserDto>('/api/auth/me', {
        method: 'PATCH',
        json: values,
        headers: { Authorization: `Bearer ${token}` },
      })
      await queryClient.invalidateQueries({ queryKey: [TAGS.AUTH] })
      await navigate({ to: redirectTo ?? '/management' })
    } catch (e) {
      const msg =
        e instanceof FetchHelperError
          ? e.message
          : e instanceof Error
            ? e.message
            : 'Something went wrong'
      setError(msg)
    }
  }

  return (
    <main className="page-wrap px-4 py-12">
      <Card className="mx-auto max-w-md p-6 sm:p-8">
        <h1 className="mb-1 text-xl font-semibold">Choose a username</h1>
        <p className="mb-6 text-sm">You can change this later.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <TextField control={control} name="username" label="Username" autoComplete="username" />

          {error ? <p className="text-destructive text-sm">{error}</p> : null}

          <Button
            type="submit"
            className="w-full rounded-none"
            disabled={isSubmitting || isLoading}
          >
            {isSubmitting ? 'Please wait…' : 'Continue'}
          </Button>

          <Button
            type="button"
            variant="secondary"
            className="w-full rounded-none"
            disabled={isSubmitting}
            onClick={() => navigate({ to: redirectTo ?? '/management' })}
          >
            Skip for now
          </Button>
        </form>
      </Card>
    </main>
  )
}
