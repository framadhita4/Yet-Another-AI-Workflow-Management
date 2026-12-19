import { useState } from 'react'

import { useNavigate } from '@tanstack/react-router'

import { MoreVerticalIcon, PencilIcon, WorkflowIcon } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { ItemCard } from '#/components/ui/item-card'
import type { AppDto } from '#/lib/types/app.type'
import WorkflowMetadataDialog from '#/routes/_apps_workflow/apps/$apps_uuid/-components/workflow-metadata-dialog'

type AppsCardProps = {
  app: AppDto
}

function AppsCard({ app }: AppsCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const navigate = useNavigate()

  const icon = app.icon
  const isImageUrl =
    icon &&
    (icon.startsWith('http://') ||
      icon.startsWith('https://') ||
      icon.startsWith('data:') ||
      icon.startsWith('/'))

  const iconElement = (
    <Avatar className="border-border bg-muted size-9 shrink-0 rounded-none border">
      {icon && isImageUrl ? (
        <AvatarImage src={icon} alt={app.name} className="object-cover" />
      ) : null}
      <AvatarFallback className="bg-muted rounded-none text-base font-normal">
        {icon && !isImageUrl ? icon : <WorkflowIcon className="text-muted-foreground size-4" />}
      </AvatarFallback>
    </Avatar>
  )

  const actionMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-accent size-7 shrink-0 rounded-none opacity-0 transition-opacity group-hover:opacity-100"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          <MoreVerticalIcon className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-none">
        <DropdownMenuItem
          className="gap-2 text-xs"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setDialogOpen(true)
          }}
        >
          <PencilIcon className="size-3" />
          Edit metadata
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <>
      <ItemCard
        onClick={() => {
          void navigate({
            to: '/apps/$apps_uuid/workflow',
            params: { apps_uuid: app.uuid },
          })
        }}
        icon={iconElement}
        title={app.name}
        description={app.description || 'No description'}
        action={actionMenu}
        footer={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="font-mono capitalize">
              {app.appType}
            </Badge>
          </div>
        }
      />

      <WorkflowMetadataDialog open={dialogOpen} onOpenChange={setDialogOpen} app={app} />
    </>
  )
}

export default AppsCard
