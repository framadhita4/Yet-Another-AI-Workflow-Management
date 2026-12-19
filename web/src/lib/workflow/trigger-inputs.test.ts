import { describe, expect, it } from 'vitest'

import { getTemplateByType } from './node-templates'
import {
  getChatHistory,
  getReachableNodes,
  getTriggerInputs,
  parseTriggerInputs,
} from './trigger-inputs'
import type { WorkflowRfNode } from './types/graph'
import type { ChatTriggerNodeData } from './types/nodes/trigger'
import { getUpstreamVariableOptions } from './upstream-variables'

const chat: WorkflowRfNode = {
  id: 'chat',
  type: 'chat_trigger',
  position: { x: 0, y: 0 },
  data: getTemplateByType('chat_trigger')!.createData('chat'),
}
const llm: WorkflowRfNode = {
  id: 'llm',
  type: 'llm_processor',
  position: { x: 0, y: 0 },
  data: getTemplateByType('llm_processor')!.createData('llm'),
}

describe('workflow trigger inputs', () => {
  it('discovers only external inputs on the selected branch, safely handling cycles', () => {
    const processor = {
      ...llm,
      data: {
        ...llm.data,
        parameters: {
          ...llm.data.parameters,
          prompt: '@{inputs.topic} @{inputs.topic} @{chat.message} @{node_x:port_out}',
        },
      },
    } as WorkflowRfNode
    const unrelated = {
      ...processor,
      id: 'other',
      data: { ...processor.data, parameters: { prompt: '@{inputs.unrelated}' } },
    } as WorkflowRfNode
    const nodes = [chat, processor, unrelated]
    const branch = getReachableNodes('chat', nodes, [
      { id: 'a', source: 'chat', target: 'llm' },
      { id: 'b', source: 'llm', target: 'llm' },
    ])
    expect(branch.map((node) => node.id)).toEqual(['chat', 'llm'])
    expect(getTriggerInputs(chat.data as ChatTriggerNodeData, branch)).toEqual([
      { name: 'topic', type: 'string', required: true },
    ])
  })

  it('detects code input references without asking for upstream outputs', () => {
    const code = getTemplateByType('code_executor')!.createData('code')
    if (code.type !== 'code_executor') throw new Error('Unexpected type')
    code.parameters.inputVars = [
      { name: 'customer', variableRef: 'inputs.customer' },
      { name: 'response', variableRef: 'node_llm:port_response' },
    ]
    expect(
      getTriggerInputs(chat.data as ChatTriggerNodeData, [
        { id: 'code', type: 'code_executor', position: { x: 0, y: 0 }, data: code },
      ]),
    ).toEqual([{ name: 'customer', type: 'string', required: true }])
  })

  it('parses zero, false, JSON and defaults without treating them as missing', () => {
    const result = parseTriggerInputs(
      [
        { name: 'count', type: 'number', required: true },
        { name: 'enabled', type: 'boolean', required: true },
        { name: 'data', type: 'json', required: true },
        { name: 'name', type: 'string', required: true, defaultValue: 'Ada' },
        { name: 'optional', type: 'string', required: false },
      ],
      { count: '0', enabled: 'false', data: '{"items":[1]}' },
    )
    expect(result.errors).toEqual({})
    expect(result.values).toEqual({ count: 0, enabled: false, data: { items: [1] }, name: 'Ada' })
  })

  it('rejects missing inputs, invalid types, duplicate names and invalid definitions', () => {
    const result = parseTriggerInputs(
      [
        { name: 'missing', type: 'string', required: true },
        { name: 'number', type: 'number', required: true },
        { name: 'json', type: 'json', required: true },
        { name: 'twice', type: 'string', required: false },
        { name: 'twice', type: 'string', required: false },
        { name: 'not valid', type: 'string', required: true },
      ],
      { number: 'NaN', json: '{' },
    )
    expect(Object.keys(result.errors)).toEqual(['missing', 'number', 'json', 'twice', 'not valid'])
  })

  it('does not read inherited object properties as user input', () => {
    expect(
      parseTriggerInputs([{ name: 'constructor', type: 'string', required: true }], {}).errors
        .constructor,
    ).toBe('This input is required.')
  })

  it('bounds chat memory and sends no history when memory is disabled', () => {
    const messages = [
      { role: 'user' as const, content: 'first' },
      { role: 'assistant' as const, content: 'second' },
      { role: 'user' as const, content: 'third' },
    ]
    expect(getChatHistory(messages, true, 2)).toEqual(messages.slice(1))
    expect(getChatHistory(messages, false, 20)).toEqual([])
    expect(getChatHistory(messages, true, NaN)).toEqual(messages)
  })

  it('makes trigger context available beyond the first downstream node', () => {
    const next = { ...llm, id: 'next' }
    const options = getUpstreamVariableOptions(
      'next',
      [chat, llm, next],
      [
        { id: 'a', source: 'chat', target: 'llm' },
        { id: 'b', source: 'llm', target: 'next' },
      ],
    )
    expect(options.map((option) => option.id)).toEqual([
      'chat.message',
      'chat.history',
      'chat.session_id',
    ])
  })

  it('creates response node template and discovers trigger inputs from its parameters', () => {
    const template = getTemplateByType('response')
    expect(template).toBeDefined()
    expect(template!.type).toBe('response')
    expect(template!.category).toBe('utility')

    const responseNode = template!.createData('resp_1')
    expect(responseNode.type).toBe('response')
    expect(responseNode.inputs).toHaveLength(1)
    expect(responseNode.outputs).toHaveLength(1)

    const configuredResponse = {
      id: 'resp_1',
      type: 'response' as const,
      position: { x: 0, y: 0 },
      data: {
        ...responseNode,
        parameters: {
          ...responseNode.parameters,
          response: 'Reply to @{inputs.user_query} with @{node_llm:port_response}',
        },
      },
    }
    const branch = [chat, configuredResponse]
    expect(getTriggerInputs(chat.data as ChatTriggerNodeData, branch)).toEqual([
      { name: 'user_query', type: 'string', required: true },
    ])
  })
})
