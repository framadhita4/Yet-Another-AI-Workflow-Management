import { Fragment, useMemo } from 'react'

import { Wrench } from 'lucide-react'

import { Button } from '#/components/ui/button'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverHeader,
  PopoverSeparator,
  PopoverTrigger,
} from '#/components/ui/layout/popover'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { Typography } from '#/components/ui/typography'
import { nodeTemplates } from '#/lib/workflow/node-templates'
import type { PluginNodeData } from '#/lib/workflow/types/nodes/processor'
import useListPlugins from '#/services/plugins/useListPlugins'

type NodeTemplate =
  | (typeof nodeTemplates)[number]
  | {
      type: 'plugin_node'
      label: string
      icon: typeof Wrench
      category: 'tool'
      createData: (id: string) => PluginNodeData
    }

interface InsertNodePopoverProps {
  onSelect: (template: NodeTemplate) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  trigger?: React.ReactNode
  anchorPoint?: { x: number; y: number }
}

const NODES_CATEGORIES = ['trigger', 'processor', 'logic', 'utility'] as const

export function InsertNodePopover({
  onSelect,
  open,
  onOpenChange,
  title = 'Insert Node',
  trigger,
  anchorPoint,
}: InsertNodePopoverProps) {
  const { data: plugins } = useListPlugins(undefined, { enabled: open })

  const nodesByCategory = useMemo(() => {
    const categories = {
      trigger: [] as typeof nodeTemplates,
      processor: [] as typeof nodeTemplates,
      logic: [] as typeof nodeTemplates,
      utility: [] as typeof nodeTemplates,
    }

    nodeTemplates.forEach((template) => {
      if (template.type === 'sub_workflow') return

      if (template.category in categories) {
        categories[template.category as keyof typeof categories].push(template)
      }
    })

    return categories
  }, [])

  const handleSelect = (template: NodeTemplate) => {
    onSelect(template)
    onOpenChange(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {trigger ? <PopoverTrigger asChild>{trigger}</PopoverTrigger> : null}
      {anchorPoint ? (
        <PopoverAnchor asChild>
          <div
            style={{
              position: 'fixed',
              left: anchorPoint.x,
              top: anchorPoint.y,
              width: 1,
              height: 1,
            }}
          />
        </PopoverAnchor>
      ) : null}

      <PopoverContent
        side="bottom"
        align={anchorPoint ? 'start' : 'center'}
        sideOffset={8}
        className="bg-paper text-popover-foreground w-72 overflow-hidden rounded-none border border-(--border)"
      >
        <PopoverHeader>{title}</PopoverHeader>

        <Tabs defaultValue="nodes" className="w-full">
          <TabsList className="h-9 w-full justify-start rounded-none border-b border-(--border) bg-transparent">
            <TabsTrigger value="nodes" className="h-9 text-xs">
              Nodes
            </TabsTrigger>
            <TabsTrigger value="plugins" className="h-9 text-xs">
              Plugins
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="nodes"
            className="m-0 max-h-80 overflow-y-auto border-none p-0 outline-none"
          >
            {NODES_CATEGORIES.map((category, index) => (
              <Fragment key={category}>
                <div className="relative mt-4 mb-2 flex flex-col">
                  <Typography
                    variant="body1"
                    className="text-muted-foreground mb-1 ml-4 text-xs font-semibold tracking-wider uppercase"
                  >
                    {category}
                  </Typography>

                  {nodesByCategory[category].map((node) => (
                    <Button
                      key={node.type}
                      size="xs"
                      variant="ghost"
                      color="secondary"
                      className="hover:bg-secondary/10 h-auto justify-start rounded-none px-4 py-2"
                      startIcon={<node.icon className="text-muted-foreground size-4 shrink-0" />}
                      onClick={() => handleSelect(node)}
                    >
                      <Typography variant="body2" className="text-sm">
                        {node.label}
                      </Typography>
                    </Button>
                  ))}
                </div>
                {index < NODES_CATEGORIES.length - 1 && <PopoverSeparator />}
              </Fragment>
            ))}
          </TabsContent>

          <TabsContent
            value="plugins"
            className="m-0 max-h-80 min-h-32 overflow-y-auto border-none p-0 outline-none"
          >
            <div className="relative mt-2 mb-2 flex flex-col">
              {(() => {
                const toolPlugins = (plugins ?? []).filter((p) => p.plugin_type === 'tool')
                if (toolPlugins.length === 0) {
                  return (
                    <div className="p-4 text-center text-sm text-(--sea-ink-soft)">
                      No tool plugins installed.
                    </div>
                  )
                }
                return toolPlugins.map((plugin) => {
                  const manifest = plugin.manifest_json as any
                  const label = manifest?.display_name || plugin.slug

                  return (
                    <Button
                      key={plugin.uuid}
                      size="xs"
                      variant="ghost"
                      color="secondary"
                      className="hover:bg-secondary/10 h-auto justify-start gap-2 rounded-none px-4 py-2"
                      startIcon={<Wrench className="size-4 shrink-0 text-orange-600" />}
                      onClick={() =>
                        handleSelect({
                          type: 'plugin_node',
                          label: label,
                          icon: Wrench,
                          category: 'tool',
                          createData: (id: string): PluginNodeData => ({
                            id: id as `node_${string}`,
                            type: 'plugin_node',
                            label: label,
                            inputs: [],
                            outputs: [
                              { id: 'port_tools' as const, label: 'tools', dataType: 'json' },
                            ],
                            parameters: {
                              pluginId: plugin.slug,
                              action: '',
                            },
                          }),
                        })
                      }
                    >
                      <div className="flex flex-col items-start gap-0">
                        <Typography variant="body2" className="-mb-1 text-sm font-medium">
                          {label}
                        </Typography>
                        <Typography variant="caption">{plugin.slug}</Typography>
                      </div>
                    </Button>
                  )
                })
              })()}
            </div>
          </TabsContent>
        </Tabs>
      </PopoverContent>
    </Popover>
  )
}
