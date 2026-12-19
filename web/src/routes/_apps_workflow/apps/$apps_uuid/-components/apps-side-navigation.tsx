import { useState } from 'react'

import { Link, useParams, useRouterState } from '@tanstack/react-router'

import { ChartLineIcon, MonitorIcon, PencilIcon, Terminal, WorkflowIcon } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'
import useGetApp from '#/services/apps/useGetApp'

import WorkflowMetadataDialog from './workflow-metadata-dialog'

const navigationItems = [
  {
    label: 'Orchestrate',
    to: '/apps/$apps_uuid/workflow',
    icon: <WorkflowIcon className="size-3" />,
  },
  {
    label: 'API Access',
    to: '/apps/$apps_uuid/api-access',
    icon: <Terminal className="size-3" />,
  },
  {
    label: 'Logs & Analytics',
    to: '/apps/$apps_uuid/logs-and-analytics',
    icon: <ChartLineIcon className="size-3" />,
  },
  {
    label: 'Monitoring',
    to: '/apps/$apps_uuid/monitoring',
    icon: <MonitorIcon className="size-3" />,
  },
]

function AppsSideNavigation() {
  const { apps_uuid } = useParams({ from: '/_apps_workflow/apps/$apps_uuid' })
  const currentRoute = useRouterState()
  const { data: app } = useGetApp(apps_uuid)
  const [dialogOpen, setDialogOpen] = useState(false)

  const icon = app?.icon
  const isImageUrl =
    icon &&
    (icon.startsWith('http://') ||
      icon.startsWith('https://') ||
      icon.startsWith('data:') ||
      icon.startsWith('/'))

  return (
    <aside className="bg-background w-64 border-r border-(--border)">
      <Button
        variant="ghost"
        className="group hover:bg-muted/50 relative flex h-auto w-full items-center gap-2.5 rounded-none border-b border-(--border) p-4 text-start"
        onClick={() => setDialogOpen(true)}
      >
        <Avatar className="border-border bg-muted size-9 shrink-0 rounded-none border">
          {icon && isImageUrl ? (
            <AvatarImage src={icon} alt={app?.name} className="object-cover" />
          ) : null}
          <AvatarFallback className="bg-muted rounded-none text-base font-normal">
            {icon && !isImageUrl ? icon : <WorkflowIcon className="text-muted-foreground size-4" />}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Typography variant="body1" className="truncate text-sm font-semibold">
              {app?.name ?? 'Workflow'}
            </Typography>
            <PencilIcon className="text-muted-foreground size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <Typography variant="caption" className="text-muted-foreground line-clamp-1 text-xs">
            {app?.description || 'Manage metadata'}
          </Typography>
        </div>
      </Button>

      {app && <WorkflowMetadataDialog open={dialogOpen} onOpenChange={setDialogOpen} app={app} />}

      <nav className="mt-4">
        {navigationItems.map((item) => {
          const isActive =
            currentRoute.location.pathname === item.to.replace('$apps_uuid', apps_uuid)

          return (
            <Button
              color={isActive ? 'primary' : 'secondary'}
              variant="ghost"
              className={cn(
                'w-full justify-start border-l-4 border-transparent',
                isActive && 'border-primary bg-muted',
              )}
              asChild
            >
              <Link key={item.to} to={item.to}>
                {item.icon}
                {item.label}
              </Link>
            </Button>
          )
        })}
      </nav>
    </aside>
  )
}

export default AppsSideNavigation
