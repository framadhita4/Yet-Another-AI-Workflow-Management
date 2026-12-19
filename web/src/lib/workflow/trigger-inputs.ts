import type { Edge } from '@xyflow/react'
import { z } from 'zod'

import type { WorkflowRfNode } from './types/graph'
import type { WorkflowNodeData } from './types/node-data'
import type { ChatMessage, TriggerNodeData, WorkflowInput } from './types/nodes/trigger'

export const workflowInputSchema = z.object({
  name: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'Use a name such as customer_name.'),
  type: z.enum(['string', 'number', 'boolean', 'json']),
  required: z.boolean(),
  defaultValue: z.string().optional(),
})

export function isTrigger(data: WorkflowNodeData): data is TriggerNodeData {
  return ['manual_trigger', 'chat_trigger', 'webhook_trigger'].includes(data.type)
}

export function getReachableNodes(
  startId: string,
  nodes: Array<WorkflowRfNode>,
  edges: Array<Edge>,
) {
  const visited = new Set<string>()
  const pending = [startId]
  while (pending.length) {
    const id = pending.shift()!
    if (visited.has(id)) continue
    const node = nodes.find((item) => item.id === id)
    if (!node || (id !== startId && isTrigger(node.data))) continue
    visited.add(id)
    pending.push(...edges.filter((edge) => edge.source === id).map((edge) => edge.target))
  }
  return nodes.filter((node) => visited.has(node.id))
}

/** Only external inputs on this trigger's branch require user values. Node outputs do not. */
export function getTriggerInputs(trigger: TriggerNodeData, branch: Array<WorkflowRfNode>) {
  const inputs = [...(trigger.parameters.inputVariables ?? [])]
  const names = new Set(inputs.map((input) => input.name))
  for (const node of branch) {
    if (isTrigger(node.data)) continue
    const parameters = JSON.stringify(node.data.parameters)
    const references = [...parameters.matchAll(/@\{inputs\.([A-Za-z_][A-Za-z0-9_]*)\}/g)].map(
      (match) => match[1],
    )
    if (node.data.type === 'code_executor') {
      for (const input of node.data.parameters.inputVars) {
        const match = /^inputs\.([A-Za-z_][A-Za-z0-9_]*)$/.exec(input.variableRef)
        if (match) references.push(match[1])
      }
    }
    for (const name of references) {
      if (names.has(name)) continue
      names.add(name)
      inputs.push({ name, type: 'string', required: true })
    }
  }
  return inputs
}

export function parseTriggerInputs(inputs: Array<WorkflowInput>, values: Record<string, string>) {
  const result: Record<string, unknown> = Object.create(null)
  const errors: Record<string, string> = Object.create(null)
  const names = new Set<string>()
  for (const input of inputs) {
    if (!workflowInputSchema.safeParse(input).success || names.has(input.name)) {
      errors[input.name] = 'Configure a unique, valid input name on the trigger.'
      continue
    }
    names.add(input.name)
    const raw = Object.hasOwn(values, input.name) ? values[input.name] : (input.defaultValue ?? '')
    if (!raw.trim()) {
      if (input.required) errors[input.name] = 'This input is required.'
      continue
    }
    try {
      if (input.type === 'number') {
        const number = Number(raw)
        if (!Number.isFinite(number)) throw new Error('Enter a valid number.')
        result[input.name] = number
      } else if (input.type === 'boolean') {
        if (!['true', 'false'].includes(raw)) throw new Error('Choose true or false.')
        result[input.name] = raw === 'true'
      } else if (input.type === 'json') {
        result[input.name] = JSON.parse(raw)
      } else {
        result[input.name] = raw
      }
    } catch {
      errors[input.name] = `Enter a valid ${input.type} value.`
    }
  }
  return { values: result, errors }
}

export function getChatHistory(messages: Array<ChatMessage>, enabled: boolean, limit: number) {
  if (!enabled) return []
  const boundedLimit = Number.isFinite(limit) ? Math.max(1, Math.min(100, Math.floor(limit))) : 20
  return messages.slice(-boundedLimit)
}
