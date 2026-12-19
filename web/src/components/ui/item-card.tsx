import React from 'react'

import { cn } from '#/lib/utils'

export interface ItemCardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  badge?: React.ReactNode
  action?: React.ReactNode
  description?: React.ReactNode
  footer?: React.ReactNode
  isClickable?: boolean
}

export function ItemCard({
  icon,
  title,
  subtitle,
  badge,
  action,
  description,
  footer,
  isClickable,
  className,
  children,
  onClick,
  ...props
}: ItemCardProps) {
  const clickable = Boolean(onClick || isClickable)

  return (
    <div
      data-slot="item-card"
      className={cn(
        'group border-border border-t-primary bg-background relative flex flex-col justify-between rounded-none border border-t-4 p-5 text-start transition-all duration-150',
        clickable && 'hover:border-primary/70 cursor-pointer hover:shadow-xs',
        className,
      )}
      onClick={onClick}
      {...props}
    >
      <div className="flex flex-col gap-3">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {icon && (
              <div className="border-border bg-paper/40 flex size-9 shrink-0 items-center justify-center border">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-foreground group-hover:text-primary truncate text-sm leading-tight font-medium transition-colors">
                {title}
              </div>
              {subtitle && (
                <div className="text-muted-foreground mt-1 truncate font-mono text-[11px]">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          {(badge || action) && (
            <div
              className="flex shrink-0 items-center gap-1.5"
              onClick={(e) => {
                if (action) e.stopPropagation()
              }}
            >
              {badge}
              {action}
            </div>
          )}
        </div>

        {/* Description */}
        {description && (
          <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {/* Optional Injected Children */}
      {children}

      {/* Footer */}
      {footer && (
        <div
          className="border-border text-muted-foreground mt-4 flex items-center justify-between border-t pt-3 font-mono text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {footer}
        </div>
      )}
    </div>
  )
}
