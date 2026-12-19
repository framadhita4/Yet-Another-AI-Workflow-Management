import type { VariableOption } from '#/components/ui/form/variable-input'
import { Card } from '#/components/ui/layout/card'
import { Spinner } from '#/components/ui/spinner'
import { Typography } from '#/components/ui/typography'
import type { ToolDto } from '#/lib/types/plugins.type'
import type { PluginNodeData } from '#/lib/workflow/types/nodes/processor'
import useGetPlugin from '#/services/plugins/useGetPlugin'
import useListPluginCredentials from '#/services/plugins/useListPluginCredentials'

type PluginFormProps = {
  nodeId: string
  nodeData: PluginNodeData
  updateNodeData: (nodeId: string, nextData: PluginNodeData) => void
  passedVariables: Array<VariableOption>
}

export function PluginForm({ nodeData }: PluginFormProps) {
  const pluginId = nodeData.parameters.pluginId
  const { data: plugin, isLoading } = useGetPlugin(pluginId || undefined)
  const { data: creds } = useListPluginCredentials(pluginId || undefined)

  if (!pluginId) {
    return <div className="text-sm text-(--sea-ink-soft)">No plugin selected for this node.</div>
  }

  if (isLoading || !plugin) {
    return <Spinner size="sm" color="primary" label="Loading plugin…" />
  }

  const manifest = plugin.manifest_json
  const tools = (manifest.tools ?? []) as Array<ToolDto>
  const credentialDefs = (manifest.credentials ?? []) as Array<unknown>

  const needsConfiguration = credentialDefs.length > 0
  const hasCredentials = (creds ?? []).length > 0

  if (needsConfiguration && !hasCredentials) {
    return (
      <div className="flex flex-col gap-3">
        <Typography variant="body1">Configuration Required</Typography>
        <Typography variant="caption" className="text-(--sea-ink-soft)">
          This plugin requires credentials to be configured. Go to the <strong>Plugins</strong> page
          to set up credentials for <span className="font-mono">{plugin.slug}</span> before using it
          in the workflow.
        </Typography>
        <div className="rounded border border-(--line) bg-(--muted) px-3 py-2 font-mono text-xs">
          {plugin.slug}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Typography variant="body1">Available Tools</Typography>
        <span className="rounded bg-(--muted) px-2 py-0.5 font-mono text-[10px] text-(--sea-ink-soft)">
          {plugin.slug}
        </span>
      </div>

      {tools.length === 0 ? (
        <Typography variant="caption" className="text-(--sea-ink-soft)">
          No tools defined in this plugin's manifest.
        </Typography>
      ) : (
        <div className="flex flex-col gap-2">
          {tools.map((tool) => (
            <Card
              key={tool.name}
              className="flex flex-col gap-0.5 rounded border border-(--line) px-3 py-2"
            >
              <Typography variant="body2" className="font-medium">
                {typeof tool.label === 'string' ? tool.label : tool.name}
              </Typography>
              <Typography variant="caption" className="text-(--sea-ink-soft)">
                {typeof tool.description === 'string' ? tool.description : ''}
              </Typography>
              <span className="mt-1 font-mono text-[10px] text-(--sea-ink-soft)">{tool.name}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
