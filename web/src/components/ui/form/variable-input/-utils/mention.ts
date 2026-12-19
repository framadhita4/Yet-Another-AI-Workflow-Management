type MentionMatch = {
  query: string
  textNode: Text
  startOffset: number
  endOffset: number
}

function getActiveMention(editor: HTMLElement): MentionMatch | null {
  const selection = window.getSelection()

  if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) {
    return null
  }

  const range = selection.getRangeAt(0)

  if (!(range.endContainer instanceof Text)) {
    return null
  }

  if (!editor.contains(range.endContainer)) {
    return null
  }

  const textValue = range.endContainer.textContent
  const beforeCaret = textValue.slice(0, range.endOffset)
  const match = /(?:^|\s)@([\w.-]*)$/.exec(beforeCaret)

  if (!match) {
    return null
  }

  return {
    query: match[1],
    textNode: range.endContainer,
    startOffset: beforeCaret.length - match[1].length - 1,
    endOffset: range.endOffset,
  }
}

export type { MentionMatch }
export { getActiveMention }
