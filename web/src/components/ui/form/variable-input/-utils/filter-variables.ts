import type { VariableOption } from './types'

function filterVariablesByQuery(variables: Array<VariableOption>, query: string) {
  const normalizedQuery = query.trim().toLowerCase()

  if (!normalizedQuery) {
    return variables
  }

  return variables.filter((variable) => {
    const haystack = [
      variable.name,
      variable.nodeName,
      variable.description,
      variable.type,
      variable.source,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return haystack.includes(normalizedQuery)
  })
}

export { filterVariablesByQuery }
