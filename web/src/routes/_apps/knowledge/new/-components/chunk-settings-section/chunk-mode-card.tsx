import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'

export default function ChunkModeCard({
  title,
  description,
  active,
  Icon,
  onClick,
}: {
  title: string
  description: string
  active: boolean
  Icon: React.ElementType
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      color={active ? 'primary' : 'secondary'}
      onClick={onClick}
      className={cn(
        'bg-background border-border flex h-full w-full flex-col items-start gap-1 border p-4 text-left whitespace-normal transition-colors',
        active ? 'border-primary' : '',
      )}
    >
      <Typography variant="body1">{title}</Typography>
      <Typography className="mb-8" variant="caption">
        {description}
      </Typography>

      <Icon className="mt-auto size-8 text-(--sea-ink-soft)" strokeWidth={1.5} />
    </Button>
  )
}
