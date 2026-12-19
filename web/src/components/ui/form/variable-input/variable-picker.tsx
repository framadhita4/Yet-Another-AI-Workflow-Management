import type { MouseEvent, ReactElement, ReactNode } from 'react'
import { cloneElement, isValidElement, useCallback, useMemo, useRef, useState } from 'react'

import { SearchIcon } from 'lucide-react'

import { Input } from '#/components/ui/form/input'
import { Popover, PopoverAnchor, PopoverContent } from '#/components/ui/layout/popover'
import { cn } from '#/lib/utils'

import { Button } from '../../button'
import { Typography } from '../../typography'
import { filterVariablesByQuery } from './-utils/filter-variables'
import type { VariableOption, VariablePickerBaseProps, VariablePickerProps } from './-utils/types'
import { VariableBadge } from './variable-badge'

function groupVariables(variables: Array<VariableOption>) {
  return [
    {
      key: 'upstream',
      label: 'Upstream nodes',
      items: variables.filter((variable) => variable.source === 'upstream'),
    },
    {
      key: 'global',
      label: 'Global variables',
      items: variables.filter((variable) => variable.source === 'global'),
    },
  ].filter((group) => group.items.length > 0)
}

function VariablePickerBase({
  open,
  variables,
  query,
  // selectedIndex,
  onSelect,
  onOpenChange,
  onQueryChange,
  // onSelectedIndexChange,
  trigger,
}: VariablePickerBaseProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)

  const filteredVariables = useMemo(
    () => filterVariablesByQuery(variables, query),
    [query, variables],
  )

  const groups = useMemo(() => groupVariables(filteredVariables), [filteredVariables])

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>{trigger}</PopoverAnchor>
      <PopoverContent sideOffset={8} align="start" className={cn('w-66 border border-(--border)')}>
        <div className="border-b border-(--border)">
          <div className="relative">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              ref={searchInputRef}
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={() => {
                if (filteredVariables.length === 0) return

                // if (event.key === 'ArrowDown') {
                //   event.preventDefault()
                //   onSelectedIndexChange((selectedIndex + 1) % filteredVariables.length)
                // }

                // if (event.key === 'ArrowUp') {
                //   event.preventDefault()
                //   onSelectedIndexChange(
                //     (selectedIndex - 1 + filteredVariables.length) % filteredVariables.length,
                //   )
                // }

                // if (event.key === 'Enter') {
                //   event.preventDefault()
                //   onSelect(filteredVariables[0])
                // }
              }}
              placeholder="Search variables..."
              className="h-9 border-none px-3 py-2 pr-3 pl-9"
            />
          </div>
        </div>
        <div className="max-h-72 overflow-y-auto p-1">
          {groups.length === 0 ? (
            <div className="text-muted-foreground px-2 py-6 text-center text-sm">
              No variables found.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.key} className="py-1">
                <div className="text-muted-foreground px-2 py-1 text-[11px] font-medium tracking-wide uppercase">
                  {group.label}
                </div>
                <div className="flex flex-col">
                  {group.items.map((variable) => {
                    // const itemIndex = filteredVariables.findIndex(
                    //   (item) => item.id === variable.id,
                    // )
                    const Icon = variable.icon

                    return (
                      <Button
                        key={variable.id}
                        type="button"
                        variant="ghost"
                        color="secondary"
                        // size="xs"
                        onMouseDown={(event) => {
                          event.preventDefault()
                          onSelect(variable)
                        }}
                        className="flex h-fit w-full justify-start rounded-none px-2 py-1 text-left text-sm transition-colors"
                        startIcon={Icon ? <Icon className="size-4" /> : null}
                      >
                        <div className="flex w-full justify-between">
                          <Typography variant="body2" className="text-sm">
                            {variable.name}
                          </Typography>
                          <Typography variant="caption">{variable.type}</Typography>
                        </div>
                      </Button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

type TriggerElementProps = { onClick?: (event: MouseEvent<HTMLElement>) => void }

function VariablePicker<TTrigger extends ReactNode | undefined = ReactNode | undefined>({
  variable,
  variables,
  onSelect,
  trigger,
  slotProps,
}: VariablePickerProps<TTrigger>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setQuery('')
    }
  }, [])

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery)
  }

  const resolvedTrigger = useMemo(() => {
    const slotTrigger = slotProps?.trigger as TriggerElementProps | undefined
    const slotOnClick = slotTrigger?.onClick

    const triggerOnClick = (event: MouseEvent<HTMLElement>) => {
      event.preventDefault()
      slotOnClick?.(event)
      handleOpenChange(true)
    }

    if (!trigger) {
      return (
        <VariableBadge
          onMouseDown={(event) => {
            event.preventDefault()
            handleOpenChange(true)
          }}
          className="cursor-pointer"
          variable={variable ?? { id: '', name: '', source: 'global' }}
          {...slotProps?.trigger}
          onClick={triggerOnClick}
        />
      )
    }

    if (!isValidElement(trigger)) {
      return trigger
    }

    const element = trigger as ReactElement<TriggerElementProps>
    const existingOnClick = element.props.onClick

    return cloneElement(element, {
      ...slotTrigger,
      onClick: (event: MouseEvent<HTMLElement>) => {
        existingOnClick?.(event)
        triggerOnClick(event)
      },
    })
  }, [trigger, variable, handleOpenChange, slotProps])

  return (
    <>
      <VariablePickerBase
        open={open}
        variables={variables}
        query={query}
        onSelect={onSelect}
        onOpenChange={handleOpenChange}
        onQueryChange={handleQueryChange}
        trigger={resolvedTrigger}
      />
    </>
  )
}

export { VariablePicker, VariablePickerBase }
