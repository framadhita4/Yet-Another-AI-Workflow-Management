import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import type { ToolDto } from '#/lib/types/plugins.type'
import { cn } from '#/lib/utils'

import { resolveLocale } from './tool-detail'

interface ToolPluginSectionProps {
  tools: Array<ToolDto>
  onSelectTool: (tool: ToolDto) => void
}

export function ToolPluginSection({ tools, onSelectTool }: ToolPluginSectionProps) {
  return (
    <div className="flex flex-col">
      <Typography variant="body1">Available tools</Typography>

      <div className="mt-2 flex flex-col gap-0">
        {tools.map((t, i) => (
          <Button
            key={t.name}
            variant="outline"
            color="secondary"
            className={cn(
              'hover:bg-muted flex h-fit flex-col items-start gap-0',
              i > 0 && 'border-t-0',
            )}
            onClick={() => onSelectTool(t)}
          >
            <Typography className="-mb-1 font-medium" variant="body2">
              {resolveLocale(t.label) || t.name}
            </Typography>
            <Typography variant="caption">{resolveLocale(t.description)}</Typography>
          </Button>
        ))}
      </div>
    </div>
  )
}
