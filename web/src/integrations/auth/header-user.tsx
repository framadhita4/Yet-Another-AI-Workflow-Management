import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import TAGS from '#/constant'
import { clearBrowserAuthToken, getBrowserAuthToken } from '#/lib/auth-cookie'
import useGetUserInfo from '#/services/auth/useGetUserInfo'

export default function HeaderUser() {
  const queryClient = useQueryClient()
  const token = typeof document !== 'undefined' ? getBrowserAuthToken() : null

  const { data: user, isPending } = useGetUserInfo()

  if (typeof document === 'undefined' || !token) {
    return (
      <Link
        search={{ redirect: '/management' }}
        to="/login"
        className="inline-flex h-9 items-center border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:hover:bg-neutral-800"
      >
        Sign in
      </Link>
    )
  }

  if (isPending) {
    return <div className="h-8 w-8 animate-pulse bg-neutral-100 dark:bg-neutral-800" />
  }

  if (!user) {
    return (
      <Link
        search={{ redirect: '/management' }}
        to="/login"
        className="inline-flex h-9 items-center border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:hover:bg-neutral-800"
      >
        Sign in
      </Link>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center bg-neutral-100 dark:bg-neutral-800">
        <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
          {user.name.charAt(0).toUpperCase() || 'U'}
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          clearBrowserAuthToken()
          void queryClient.invalidateQueries({ queryKey: [TAGS.AUTH] })
        }}
        className="h-9 flex-1 border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:hover:bg-neutral-800"
      >
        Sign out
      </button>
    </div>
  )
}
