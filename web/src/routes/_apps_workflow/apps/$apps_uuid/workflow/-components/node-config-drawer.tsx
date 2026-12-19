import { memo, useEffect, useRef, useState } from 'react'

import { XIcon } from 'lucide-react'

import type { VariableOption } from '#/components/ui/form/variable-input'
import {
  Card,
  CardContent,
  CardHeader,
  CardHeaderAction,
  CardTitle,
} from '#/components/ui/layout/card'
import { isTrigger } from '#/lib/workflow/trigger-inputs'
import type { WorkflowNodeType } from '#/lib/workflow/types/enums'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import { ConditionForm } from './forms/logic/condition-form'
import { LoopForm } from './forms/logic/loop-form'
import { CodeExecutorForm } from './forms/processor/code-executor-form'
import { DocsExtractorForm } from './forms/processor/docs-extractor-form'
import { KnowledgeBaseForm } from './forms/processor/knowledge-base-form'
import { LlmProcessorForm } from './forms/processor/llm-processor-form'
import { PluginForm } from './forms/processor/plugin-form'
import { ChatTriggerForm } from './forms/trigger/chat-trigger-form'
import { ManualTriggerForm } from './forms/trigger/start-trigger-form'
import { TriggerInputEditor } from './forms/trigger/trigger-input-editor'
import { WebhookTriggerForm } from './forms/trigger/webhook-trigger-form'
import { DelayForm } from './forms/utility/delay-form'
import { ErrorHandlerForm } from './forms/utility/error-handler-form'
import { ResponseForm } from './forms/utility/response-form'

type NodeConfigDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  nodeId: string | null
  nodeType: WorkflowNodeType | null
  nodeData: WorkflowNodeData | null
  updateNodeData: (nodeId: string, nextData: WorkflowNodeData) => void
  passedVariables: Array<VariableOption>
}

function DrawerBody({
  nodeId,
  nodeData,
  updateNodeData,
  passedVariables,
}: Pick<NodeConfigDrawerProps, 'nodeId' | 'nodeData' | 'updateNodeData' | 'passedVariables'>) {
  if (!nodeId || !nodeData) {
    return <div className="p-6 text-sm text-(--sea-ink-soft)">Select a node to configure.</div>
  }

  if (nodeData.type === 'webhook_trigger') {
    return (
      <WebhookTriggerForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'manual_trigger') {
    return (
      <ManualTriggerForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'chat_trigger') {
    return (
      <ChatTriggerForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'llm_processor') {
    return (
      <LlmProcessorForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'plugin_node') {
    return (
      <PluginForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'knowledge_base') {
    return (
      <KnowledgeBaseForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'code_executor') {
    return (
      <CodeExecutorForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'docs_extractor') {
    return (
      <DocsExtractorForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'condition') {
    return (
      <ConditionForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'loop') {
    return (
      <LoopForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'delay') {
    return (
      <DelayForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'error_handler') {
    return (
      <ErrorHandlerForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  if (nodeData.type === 'response') {
    return (
      <ResponseForm
        nodeId={nodeId}
        nodeData={nodeData}
        updateNodeData={(_nodeId, nextData) =>
          updateNodeData(_nodeId, nextData as WorkflowNodeData)
        }
        passedVariables={passedVariables}
      />
    )
  }

  return <div className="p-6 text-sm text-(--sea-ink-soft)">Unsupported node type.</div>
}

function EditableNodeLabel({
  nodeId,
  nodeData,
  updateNodeData,
}: Pick<NodeConfigDrawerProps, 'nodeId' | 'nodeData' | 'updateNodeData'>) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(nodeData?.label ?? '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setValue(nodeData?.label ?? '')
    setEditing(false)
  }, [nodeId, nodeData?.label])

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  function commit() {
    const trimmed = value.trim()
    if (!trimmed) {
      setValue(nodeData?.label ?? '')
      setEditing(false)
      return
    }
    if (nodeId && nodeData && trimmed !== nodeData.label) {
      updateNodeData(nodeId, { ...nodeData, label: trimmed })
    }
    setEditing(false)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') commit()
    if (e.key === 'Escape') {
      setValue(nodeData?.label ?? '')
      setEditing(false)
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="min-w-0 flex-1 truncate bg-transparent p-4 text-base leading-none font-semibold tracking-tight ring-0 outline-none focus:outline-none"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
    )
  }

  return (
    <CardTitle
      className="hover:bg-muted min-w-0 flex-1 cursor-text truncate p-4"
      onClick={() => setEditing(true)}
      title="Click to rename"
    >
      {nodeData?.label ?? 'Node Configuration'}
    </CardTitle>
  )
}

export default memo(function NodeConfigDrawer({
  onOpenChange,
  nodeId,
  nodeType: _nodeType,
  nodeData,
  updateNodeData,
  passedVariables,
}: NodeConfigDrawerProps) {
  return (
    <Card className="flex w-100 flex-col border-t-0">
      <CardHeader outline className="flex flex-row items-center justify-between gap-2 p-0">
        <EditableNodeLabel nodeId={nodeId} nodeData={nodeData} updateNodeData={updateNodeData} />

        <CardHeaderAction onClick={() => onOpenChange(false)}>
          <XIcon className="h-4 w-4" />
        </CardHeaderAction>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
        <DrawerBody
          nodeId={nodeId}
          nodeData={nodeData}
          updateNodeData={updateNodeData}
          passedVariables={passedVariables}
        />
        {nodeId && nodeData && isTrigger(nodeData) && (
          <TriggerInputEditor
            inputs={nodeData.parameters.inputVariables ?? []}
            onChange={(inputVariables) =>
              updateNodeData(
                nodeId,
                Object.assign({}, nodeData, {
                  parameters: { ...nodeData.parameters, inputVariables },
                }),
              )
            }
          />
        )}
      </CardContent>
    </Card>
  )
})
