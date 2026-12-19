import { ArrowLeft } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import type { ToolDto } from '#/lib/types/plugins.type'
import { cn } from '#/lib/utils'

export function resolveLocale(value: string | Record<string, string> | undefined): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  return value['en_US'] || Object.values(value)[0] || ''
}

interface ToolDetailProps {
  tool: ToolDto
  onBack: () => void
}

export function ToolDetail({ tool, onBack }: ToolDetailProps) {
  const label = resolveLocale(tool.label) || tool.name
  const description = resolveLocale(tool.description)

  return (
    <div className="flex flex-col">
      <div className="border-border flex items-center gap-2 border-b px-6 py-4">
        <Typography variant="body2" className="font-medium">
          {label}
        </Typography>
      </div>

      <div className="flex flex-col gap-6 overflow-y-auto p-6">
        {description && (
          <Typography variant="caption" className="text-muted-foreground">
            {description}
          </Typography>
        )}

        {tool.parameters && tool.parameters.length > 0 && (
          <div className="flex flex-col gap-2">
            <Typography variant="body2" className="font-medium">
              Parameters
            </Typography>
            <div className="border-border flex flex-col border">
              {tool.parameters.map((param, i) => (
                <div
                  key={param.name}
                  className={cn('flex flex-col gap-1 px-3 py-2', i > 0 && 'border-border border-t')}
                >
                  <div className="flex items-center gap-2">
                    <code className="text-foreground font-mono text-xs font-medium">
                      {param.name}
                    </code>
                    <span className="text-muted-foreground font-mono text-xs">{param.type}</span>
                    {param.required && (
                      <span className="bg-primary/10 text-primary px-1 text-xs font-medium">
                        required
                      </span>
                    )}
                  </div>
                  {param.options && param.options.length > 0 && (
                    <Typography variant="caption" className="text-muted-foreground">
                      Options:{' '}
                      {param.options
                        .map((o) => (
                          <code key={o} className="font-mono">
                            {o}
                          </code>
                        ))
                        .reduce<Array<React.ReactNode>>(
                          (acc, el, idx) => (idx === 0 ? [el] : [...acc, ', ', el]),
                          [],
                        )}
                    </Typography>
                  )}
                  {param.default !== undefined && (
                    <Typography variant="caption" className="text-muted-foreground">
                      Default: <code className="font-mono">{String(param.default)}</code>
                    </Typography>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tool.output && (
          <div className="flex flex-col gap-2">
            <Typography variant="body2" className="font-medium">
              Output
            </Typography>
            <div className="border-border border px-3 py-2">
              <span className="text-muted-foreground font-mono text-xs">{tool.output.type}</span>
            </div>
          </div>
        )}

        <Button
          color="secondary"
          size="sm"
          onClick={onBack}
          className="w-fit pr-12!"
          startIcon={<ArrowLeft />}
        >
          Back
        </Button>
      </div>
    </div>
  )
}
