import { Panel } from '@xyflow/react'
import { AlertCircle, Check, Cloud, Loader2, Pencil } from 'lucide-react'

import { Avatar, AvatarImage } from '#/components/ui/avatar'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'

import type { WorkflowAutosaveStatus } from '../-hooks/use-workflow-autosave'

export interface WorkflowAutosaveStatusProps {
  workflowName?: string
  icon?: string
  status: WorkflowAutosaveStatus
  onEditMetadata?: () => void
  className?: string
}

const STATUS_LABEL: Record<WorkflowAutosaveStatus, string> = {
  saved: 'Saved',
  saving: 'Saving…',
  dirty: 'Unsaved changes',
  error: 'Save failed',
}

function StatusIcon({ status }: { status: WorkflowAutosaveStatus }) {
  switch (status) {
    case 'saved':
      return <Check className="text-success size-3.5 shrink-0" aria-hidden />
    case 'saving':
      return (
        <Loader2 className="text-muted-foreground size-3.5 shrink-0 animate-spin" aria-hidden />
      )
    case 'dirty':
      return <Cloud className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
    case 'error':
      return <AlertCircle className="text-destructive size-3.5 shrink-0" aria-hidden />
  }
}

export function WorkflowAutosaveStatusPanel({
  workflowName,
  icon,
  status,
  onEditMetadata,
  className,
}: WorkflowAutosaveStatusProps) {
  const isImageUrl =
    icon &&
    (icon.startsWith('http://') ||
      icon.startsWith('https://') ||
      icon.startsWith('data:') ||
      icon.startsWith('/'))

  return (
    <Panel position="top-right">
      <div
        className={cn(
          'bg-background dark:bg-input/30 dark:border-input flex items-center gap-3 rounded-none border px-3 py-2 shadow-sm',
          className,
        )}
      >
        {onEditMetadata ? (
          <button
            type="button"
            onClick={onEditMetadata}
            className="group/btn flex items-center gap-1.5 transition-opacity hover:opacity-80 focus:outline-none"
            title="Edit workflow metadata"
          >
            {icon && isImageUrl ? (
              <Avatar className="size-4 shrink-0 rounded-none">
                <AvatarImage src={icon} alt={workflowName} className="object-cover" />
              </Avatar>
            ) : icon ? (
              <span className="text-xs leading-none">{icon}</span>
            ) : null}
            {workflowName ? (
              <Typography
                variant="caption"
                className="max-w-40 truncate font-medium underline-offset-2 group-hover/btn:underline"
              >
                {workflowName}
              </Typography>
            ) : null}
            <Pencil className="text-muted-foreground size-2.5 opacity-0 transition-opacity group-hover/btn:opacity-100" />
          </button>
        ) : (
          workflowName && (
            <div className="flex items-center gap-1.5">
              {icon && isImageUrl ? (
                <Avatar className="size-4 shrink-0 rounded-none">
                  <AvatarImage src={icon} alt={workflowName} className="object-cover" />
                </Avatar>
              ) : icon ? (
                <span className="text-xs leading-none">{icon}</span>
              ) : null}
              <Typography variant="caption" className="max-w-40 truncate font-medium">
                {workflowName}
              </Typography>
            </div>
          )
        )}
        <div className="flex items-center gap-1.5">
          <StatusIcon status={status} />
          <Typography
            variant="caption"
            className={cn(
              'text-muted-foreground',
              status === 'error' && 'text-destructive',
              status === 'saved' && 'text-success',
            )}
          >
            {STATUS_LABEL[status]}
          </Typography>
        </div>
      </div>
    </Panel>
  )
}
