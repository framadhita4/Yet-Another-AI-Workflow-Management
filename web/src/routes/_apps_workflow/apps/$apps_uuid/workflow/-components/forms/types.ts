import type { VariableOption } from '#/components/ui/form/variable-input'
import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

export type NodeConfigFormOperation<TNodeData extends WorkflowNodeData> = (
  nodeId: string,
  nextData: TNodeData | ((prev: TNodeData) => TNodeData),
) => void

export type NodeConfigFormProps<TNodeData extends WorkflowNodeData> = {
  nodeId: string
  nodeData: TNodeData
  updateNodeData: NodeConfigFormOperation<TNodeData>
  passedVariables: Array<VariableOption> // Variables passed from previous node flow
}
