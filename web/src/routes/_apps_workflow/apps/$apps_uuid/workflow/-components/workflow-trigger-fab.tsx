import { useState } from 'react'

import type { Edge } from '@xyflow/react'
import { Panel } from '@xyflow/react'
import { MessageSquare, Play, Webhook } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { isTrigger } from '#/lib/workflow/trigger-inputs'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'

import { WorkflowTriggerTest } from './workflow-trigger-test'

export function WorkflowTriggerFab({
  appId,
  nodes,
  edges,
  onConfigure,
}: {
  appId: string
  nodes: Array<WorkflowRfNode>
  edges: Array<Edge>
  onConfigure: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [busy, setBusy] = useState(false)
  const triggers = nodes.filter((node) => isTrigger(node.data))
  const selected = triggers.find((node) => node.id === selectedId) ?? triggers.at(0)
  const Icon =
    selected?.data.type === 'chat_trigger'
      ? MessageSquare
      : selected?.data.type === 'webhook_trigger'
        ? Webhook
        : Play

  return (
    <>
      <Panel position="bottom-center">
        <div className="border-border bg-background flex items-center gap-3 border p-2">
          {selected ? (
            <>
              <div className="hidden px-2 text-xs sm:block">
                <p className="text-muted-foreground">
                  Starting point{triggers.length > 1 ? ` · ${triggers.length} available` : ''}
                </p>
                <p className="max-w-48 truncate font-medium">{selected.data.label}</p>
              </div>
              <Button id="workflow-run-btn" size="sm" onClick={() => setOpen(true)}>
                <Icon className="size-4" />
                {busy
                  ? 'View progress'
                  : selected.data.type === 'chat_trigger'
                    ? 'Test chat'
                    : selected.data.type === 'webhook_trigger'
                      ? 'Test webhook'
                      : 'Test workflow'}
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground max-w-80 px-2 text-sm">
              Add a Manual, Chat or Webhook Trigger to choose where this workflow starts.
              Right-click the canvas to add a node.
            </p>
          )}
        </div>
      </Panel>
      {triggers.map(
        (node) =>
          isTrigger(node.data) && (
            <WorkflowTriggerTest
              key={node.id}
              appId={appId}
              nodeId={node.id}
              trigger={node.data}
              nodes={nodes}
              edges={edges}
              triggers={triggers}
              open={open && selected?.id === node.id}
              onOpenChange={setOpen}
              onSelect={setSelectedId}
              onConfigure={() => {
                setOpen(false)
                onConfigure(node.id)
              }}
              busy={busy}
              setBusy={setBusy}
            />
          ),
      )}
    </>
  )
}
