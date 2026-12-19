import type { ChatTriggerNodeData } from '#/lib/workflow/types/nodes/trigger'

import type { NodeConfigFormProps } from '../../types'
import { triggerFieldClass } from '../trigger-input-editor'

export function ChatTriggerForm({
  nodeId,
  nodeData,
  updateNodeData,
}: NodeConfigFormProps<ChatTriggerNodeData>) {
  const memory = nodeData.parameters.memory ?? { enabled: false, maxMessages: 20 }
  function updateMemory(patch: Partial<typeof memory>) {
    updateNodeData(nodeId, {
      ...nodeData,
      parameters: { ...nodeData.parameters, memory: { ...memory, ...patch } },
    })
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Start this workflow by sending a message in the test panel. The message is available as{' '}
        <code>chat.message</code>.
      </p>
      <section className="border-border flex flex-col gap-3 border p-4">
        <label className="flex items-center justify-between gap-3 text-sm font-semibold">
          Conversation memory
          <input
            type="checkbox"
            checked={memory.enabled}
            onChange={(e) => updateMemory({ enabled: e.target.checked })}
          />
        </label>
        <p className="text-muted-foreground text-xs">
          Keep earlier messages in this test conversation. Memory belongs to this chat trigger, so
          no extra node is needed. Closing the panel keeps it; reloading the editor clears it.
        </p>
        {memory.enabled && (
          <label className="flex flex-col gap-1 text-xs">
            Previous messages to include (1–100)
            <input
              type="number"
              min={1}
              max={100}
              step={1}
              className={triggerFieldClass}
              value={memory.maxMessages}
              onChange={(e) =>
                updateMemory({
                  maxMessages: Math.max(1, Math.min(100, Math.floor(Number(e.target.value) || 1))),
                })
              }
            />
          </label>
        )}
      </section>
      <div className="border-border border p-3 text-xs">
        <p className="font-semibold">Available to downstream nodes</p>
        <p className="mt-2">
          <code>chat.message</code> — current message
        </p>
        <p className="mt-2">
          <code>chat.history</code> — earlier messages; empty when memory is off
        </p>
        <p className="mt-2">
          <code>chat.session_id</code> — current conversation
        </p>
        <p className="text-muted-foreground mt-3">
          Select these variables in a downstream prompt to pass conversation context to your model.
        </p>
      </div>
    </div>
  )
}
