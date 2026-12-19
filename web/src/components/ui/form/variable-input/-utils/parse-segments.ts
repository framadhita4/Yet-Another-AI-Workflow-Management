import { VARIABLE_TOKEN_PATTERN } from './constants'
import type { EditorSegment, VariableOption } from './types'

function parseValueToSegments(value: string, variablesById: Map<string, VariableOption>) {
  const segments: Array<EditorSegment> = []
  let lastIndex = 0

  for (const match of value.matchAll(VARIABLE_TOKEN_PATTERN)) {
    const token = match[0]
    const variableId = match[1]
    const index = match.index

    if (index > lastIndex) {
      segments.push({
        type: 'text',
        value: value.slice(lastIndex, index),
      })
    }

    const variable = variablesById.get(variableId)

    if (!variable) {
      segments.push({
        type: 'text',
        value: token,
      })
    } else {
      segments.push({
        type: 'variable',
        value: token,
        variableId,
      })
    }

    lastIndex = index + token.length
  }

  if (lastIndex < value.length) {
    segments.push({
      type: 'text',
      value: value.slice(lastIndex),
    })
  }

  return segments
}

export { parseValueToSegments }
