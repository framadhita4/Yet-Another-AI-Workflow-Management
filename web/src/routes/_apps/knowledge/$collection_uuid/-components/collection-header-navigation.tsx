import { useQueryClient } from '@tanstack/react-query'
import { Link, useParams, useRouter, useRouterState } from '@tanstack/react-router'

import { ArrowLeftIcon, FileTextIcon, SearchIcon, Trash2Icon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import TAGS from '#/constant'
import { cn } from '#/lib/utils'
import useDeleteCollection from '#/services/knowledge/useDeleteCollection'
import useGetCollection from '#/services/knowledge/useGetCollection'

const navigationItems = [
  {
    label: 'Documents',
    to: '/knowledge/$collection_uuid',
    icon: <FileTextIcon className="size-3" />,
  },
  {
    label: 'Search',
    to: '/knowledge/$collection_uuid/search',
    icon: <SearchIcon className="size-3" />,
  },
] as const

function isNavItemActive(pathname: string, to: string, collectionUuid: string) {
  const resolvedPath = to.replace('$collection_uuid', collectionUuid)

  if (to === '/knowledge/$collection_uuid') {
    return pathname === resolvedPath || pathname === `${resolvedPath}/`
  }

  return pathname === resolvedPath || pathname.startsWith(`${resolvedPath}/`)
}

function CollectionHeaderNavigation() {
  const qc = useQueryClient()
  const router = useRouter()

  const { collection_uuid } = useParams({ from: '/_apps/knowledge/$collection_uuid' })
  const { location } = useRouterState()

  const collection = useGetCollection(collection_uuid)
  const del = useDeleteCollection({
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })
      await router.navigate({ to: '/knowledge' })
    },
  })

  if (collection.isLoading) {
    return (
      <header className="bg-background -mx-46 shrink-0 border-b border-(--border) px-46 py-6">
        <Typography variant="body2">Loading…</Typography>
      </header>
    )
  }

  if (collection.isError || !collection.data) {
    return (
      <header className="bg-background -mx-46 shrink-0 border-b border-(--border) px-46 py-6">
        <Typography variant="body2" className="text-destructive">
          Collection not found.
        </Typography>
      </header>
    )
  }

  return (
    <header className="bg-background -mx-46 shrink-0 border-b">
      <div className="flex flex-col gap-14 px-46 pt-6">
        <Link
          to="/knowledge"
          className="-ml-4 w-fit text-xs text-(--sea-ink-soft) no-underline hover:text-(--sea-ink)"
        >
          <Button variant="ghost" color="secondary" size="sm" startIcon={<ArrowLeftIcon />}>
            Knowledge
          </Button>
        </Link>

        <div className="mb-6">
          <Typography variant="h3" as="h1">
            {collection.data.name}
          </Typography>
          <Typography variant="body2" className="max-w-xl">
            {collection.data.description}
          </Typography>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t px-46">
        <nav className="flex items-center">
          {navigationItems.map((item) => {
            const isActive = isNavItemActive(location.pathname, item.to, collection_uuid)

            return (
              <Link key={item.to} to={item.to} params={{ collection_uuid }}>
                <Button
                  variant="ghost"
                  color={isActive ? 'primary' : 'secondary'}
                  startIcon={item.icon}
                  size="sm"
                  className={cn(
                    'rounded-none border-t-2 border-transparent px-4',
                    isActive && 'border-primary bg-muted',
                  )}
                >
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>

        <Button
          variant="ghost"
          color="destructive"
          size="sm"
          endIcon={<Trash2Icon />}
          disabled={del.isPending}
          onClick={() => void del.mutateAsync(collection_uuid)}
        >
          Delete Collection
        </Button>
      </div>
    </header>
  )
}

export default CollectionHeaderNavigation
