/** Human-readable label for one separator token in UI / summaries. */
export function formatSeparatorDisplay(s: string): string {
  if (s === '') return '(empty)'
  if (s === ' ') return '(space)'
  return s
    .split('')
    .map((ch) => {
      if (ch === '\n') return '\\n'
      if (ch === '\t') return '\\t'
      return ch
    })
    .join('')
}

export function formatSeparatorsSummary(separators: Array<string>): string {
  return separators.map(formatSeparatorDisplay).join(' → ')
}
