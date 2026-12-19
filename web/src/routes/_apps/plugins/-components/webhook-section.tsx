import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import useCreatePluginWebhook from '#/services/plugins/useCreatePluginWebhook'

interface WebhookSectionProps {
  pluginSlug: string
}

export function WebhookSection({ pluginSlug }: WebhookSectionProps) {
  const [webhookPath, setWebhookPath] = useState<string | null>(null)
  const wh = useCreatePluginWebhook()

  return (
    <div className="flex flex-col gap-2 rounded border border-(--line) p-4">
      <Typography variant="body2" className="font-medium">
        Webhooks
      </Typography>
      <Typography variant="caption" className="text-muted-foreground">
        Create a public path the YAWM API will forward to your running plugin.
      </Typography>
      {webhookPath && <code className="block text-xs break-all">{webhookPath}</code>}
      <Button
        variant="secondary"
        className="w-fit"
        disabled={wh.isPending}
        onClick={() => {
          wh.mutate(pluginSlug, {
            onSuccess: (r) => setWebhookPath(r.url_path),
          })
        }}
      >
        {wh.isPending ? 'Generating…' : 'Generate webhook URL'}
      </Button>
    </div>
  )
}
