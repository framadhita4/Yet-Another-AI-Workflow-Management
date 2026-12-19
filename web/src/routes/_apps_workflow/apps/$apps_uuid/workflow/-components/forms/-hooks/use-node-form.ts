import { useEffect } from 'react'

import type { DefaultValues, FieldValues } from 'react-hook-form'
import { useForm } from 'react-hook-form'

import type { WorkflowNodeData } from '#/lib/workflow/types/node-data'

import type { NodeConfigFormProps } from '../types'

type UseNodeFormOptions<TData extends WorkflowNodeData, TParams extends FieldValues> = Pick<
  NodeConfigFormProps<TData>,
  'nodeId' | 'updateNodeData'
> & {
  defaultValues: DefaultValues<TParams>
}

/**
 * Shared hook that wires up react-hook-form for a node config form and
 * automatically syncs every value change back to the ReactFlow node store
 * via `updateNodeData`.
 *
 * Usage:
 * ```ts
 * const form = useNodeForm<LoopNodeData, LoopParameters>({
 *   nodeId,
 *   updateNodeData,
 *   defaultValues: nodeData.parameters,
 * })
 * ```
 */
export function useNodeForm<
  TData extends WorkflowNodeData,
  TParams extends FieldValues = TData['parameters'] & FieldValues,
>({ nodeId, updateNodeData, defaultValues }: UseNodeFormOptions<TData, TParams>) {
  const form = useForm<TParams>({ defaultValues })

  useEffect(() => {
    const subscription = form.watch((value) => {
      updateNodeData(nodeId, (prev) => ({
        ...prev,
        parameters: value as TData['parameters'],
      }))
    })
    return () => subscription.unsubscribe()
  }, [form, form.watch, updateNodeData, nodeId])

  return form
}
