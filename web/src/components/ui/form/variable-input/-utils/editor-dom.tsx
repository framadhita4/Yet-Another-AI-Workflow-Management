import { renderToString } from 'react-dom/server'

import { VariableBadge } from '../variable-badge'
import { parseValueToSegments } from './parse-segments'
import type { VariableOption } from './types'

/**
 * Populates the contentEditable editor from a serialized value (initial + external updates).
 */
function renderValueToDOM(
  editor: HTMLElement,
  value: string,
  variablesById: Map<string, VariableOption>,
) {
  editor.replaceChildren()

  const segments = parseValueToSegments(value, variablesById)

  for (const segment of segments) {
    if (segment.type === 'text') {
      editor.appendChild(document.createTextNode(segment.value))
      continue
    }

    const variable = variablesById.get(segment.variableId)

    if (!variable) {
      editor.appendChild(document.createTextNode(segment.value))
      continue
    }

    renderBadgeToDOM(editor, variable)
  }
}

/**
 * Creates a variable badge DOM node without inserting it.
 * @param variable - The variable to create the badge for.
 */
function createBadgeNode(variable: VariableOption): Node {
  const Badge = <VariableBadge variable={variable} />
  return new DOMParser().parseFromString(renderToString(Badge), 'text/html').body.firstChild as Node
}

/**
 * Renders a variable badge to the editor.
 * @param editor - The editor to render the badge to.
 * @param variable - The variable to render the badge for.
 */
function renderBadgeToDOM(editor: HTMLElement, variable: VariableOption, trailingSpace?: boolean) {
  editor.appendChild(createBadgeNode(variable))

  // Ensure there is always a trailing text node so the cursor can be placed
  // after the last badge and typing works correctly.
  if (editor.lastChild && isVariableElement(editor.lastChild)) {
    editor.appendChild(document.createTextNode(trailingSpace ? ' ' : ''))
  }
}

/**
 * Checks if a node is a variable element.
 * @param node - The node to check.
 * @returns True if the node is a variable element, false otherwise.
 */
function isVariableElement(node: Node | null): node is HTMLElement {
  return Boolean(node instanceof HTMLElement && node.dataset.variableId && node.dataset.slot)
}

/**
 * Serializes a node to a string.
 * @param node - The node to serialize.
 * @returns The serialized node.
 */
function serializeEditorNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? ''
  }

  if (!(node instanceof HTMLElement)) {
    return ''
  }

  if (node.tagName === 'BR') {
    return '\n'
  }

  if (isVariableElement(node)) {
    return `@{${node.dataset.variableId}}`
  }

  return Array.from((node as HTMLElement).childNodes)
    .map(serializeEditorNode)
    .join('')
}

/**
 * Serializes the editor content.
 * @param editor - The editor to serialize the content from.
 * @returns The serialized editor content.
 */
function serializeEditorContent(editor: HTMLElement) {
  return Array.from(editor.childNodes).map(serializeEditorNode).join('')
}

/**
 * Gets the length of a node.
 * @param node - The node to get the length of.
 * @returns The length of the node.
 */
function getNodeLength(node: Node): number {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent?.length ?? 0
  }

  if (isVariableElement(node)) {
    return 1
  }

  return Array.from(node.childNodes).reduce(
    (total, childNode) => total + getNodeLength(childNode),
    0,
  )
}

/**
 * Gets the selection offset in the editor.
 * @param editor - The editor to get the selection offset from.
 * @returns The selection offset or null if the selection is not in the editor.
 */
function getSelectionOffset(editor: HTMLElement): number | null {
  const selection = window.getSelection()

  if (!selection || selection.rangeCount === 0) {
    return null
  }

  const range = selection.getRangeAt(0)

  if (!editor.contains(range.endContainer)) {
    return null
  }

  let offset = 0
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)

  let currentNode = walker.nextNode()
  while (currentNode) {
    if (currentNode === range.endContainer) {
      if (currentNode.nodeType === Node.TEXT_NODE) {
        offset += range.endOffset
      } else {
        offset += Array.from(currentNode.childNodes)
          .slice(0, range.endOffset)
          .reduce((total, childNode) => total + getNodeLength(childNode), 0)
      }

      return offset
    }

    if (isVariableElement(currentNode)) {
      offset += 1
      currentNode = walker.nextSibling()
      continue
    }

    if (currentNode.nodeType === Node.TEXT_NODE) {
      offset += currentNode.textContent?.length ?? 0
    }

    currentNode = walker.nextNode()
  }

  return offset
}

/**
 * Restores the selection to the editor at the target offset.
 * @param editor - The editor to restore the selection to.
 * @param targetOffset - The target offset to restore the selection to.
 */
function restoreSelection(editor: HTMLElement, targetOffset: number | null) {
  if (targetOffset === null) return

  const selection = window.getSelection()
  if (!selection) return

  const range = document.createRange()
  let remaining = targetOffset
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)

  let currentNode = walker.nextNode()
  while (currentNode) {
    if (isVariableElement(currentNode)) {
      if (remaining <= 1) {
        range.setStartAfter(currentNode)
        range.collapse(true)
        selection.removeAllRanges()
        selection.addRange(range)
        return
      }

      remaining -= 1
      currentNode = walker.nextSibling()
      continue
    }

    if (currentNode.nodeType === Node.TEXT_NODE) {
      const textLength = currentNode.textContent?.length ?? 0

      if (remaining <= textLength) {
        range.setStart(currentNode, remaining)
        range.collapse(true)
        selection.removeAllRanges()
        selection.addRange(range)
        return
      }

      remaining -= textLength
    }

    currentNode = walker.nextNode()
  }

  range.selectNodeContents(editor)
  range.collapse(false)
  selection.removeAllRanges()
  selection.addRange(range)
}

/**
 * Focuses the editor.
 * @param editor - The editor to focus.
 */
function focusEditor(editor: HTMLElement | null) {
  if (!editor) return
  editor.focus()
}

export {
  createBadgeNode,
  focusEditor,
  getNodeLength,
  getSelectionOffset,
  isVariableElement,
  renderBadgeToDOM,
  renderValueToDOM,
  restoreSelection,
  serializeEditorContent,
  serializeEditorNode,
}
