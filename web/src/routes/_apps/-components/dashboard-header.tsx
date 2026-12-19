import { Link, useRouterState } from '@tanstack/react-router'

import { BlocksIcon, BookIcon, CodeIcon, SearchIcon, WrenchIcon } from 'lucide-react'

import ThemeToggle from '#/components/ThemeToggle'
import { Avatar, AvatarFallback } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import Separator from '#/components/ui/layout/separator'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'
import useGetUserInfo from '#/services/auth/useGetUserInfo'

const nvaigationItems = [
  // {
  //   icon: <SearchIcon className="size-4" />,
  //   label: 'Explore',
  //   to: '/explore',
  // },
  {
    icon: <CodeIcon className="size-4" />,
    label: 'Studio',
    to: '/apps',
  },
  {
    icon: <BookIcon className="size-4" />,
    label: 'Knowledge',
    to: '/knowledge',
  },
  {
    icon: <WrenchIcon className="size-4" />,
    label: 'Tools',
    to: '/tools',
  },
  {
    icon: <BlocksIcon className="size-4" />,
    label: 'Plugins',
    to: '/plugins',
  },
]

function DashboardHeader() {
  const currentRoute = useRouterState({
    select: (state) => state.location.pathname,
  })

  const { data: user } = useGetUserInfo()

  const isActive = (to: string) => currentRoute === to

  return (
    <header className="bg-background flex items-center justify-between border-b border-(--border) px-10">
      <div className="flex items-center">
        <Link to="/">
          <Typography variant="h6">YAWM</Typography>
        </Link>

        <Separator orientation="vertical" className="mx-12 h-6" />

        <nav className="flex items-center">
          {nvaigationItems.map((item) => (
            <Link key={item.to} to={item.to}>
              <Button
                startIcon={item.icon}
                // variant={isActive(item.to) ? 'secondary' : 'ghost'}
                variant={'ghost'}
                color={isActive(item.to) ? 'primary' : 'secondary'}
                className={cn(
                  'border-b-2 border-transparent',
                  isActive(item.to) ? 'border-primary' : '',
                )}
                size="lg"
              >
                {item.label}
              </Button>
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-x-3 gap-y-2">
        <ThemeToggle />
        <Button variant="ghost" color="secondary" size="icon" asChild>
          <Avatar>
            {/* <AvatarImage src={user?.profile_picture} /> */}
            <AvatarFallback>{user?.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Button>
      </div>
    </header>
  )
}

export default DashboardHeader
