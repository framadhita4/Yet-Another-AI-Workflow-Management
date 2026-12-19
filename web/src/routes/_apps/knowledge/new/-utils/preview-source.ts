import type { DataSourceFormType } from './knowledge.schema'

/** Stable preview ids for the primary document used in chunk preview (first file or pasted text). */
export function getPreviewDocumentReference(dataSource: DataSourceFormType): {
  documentUuid: string
  documentName: string
} {
  if (dataSource.kind === 'files' && dataSource.files.length > 0) {
    const file = dataSource.files[0].file
    return {
      documentUuid: `preview:file:${encodePreviewKey(file.name)}`,
      documentName: file.name,
    }
  }

  if (dataSource.kind === 'text') {
    const title = dataSource.title.trim()
    const label = title.length > 0 ? title : 'Pasted text'
    return {
      documentUuid: `preview:text:${encodePreviewKey(label)}`,
      documentName: label,
    }
  }

  return {
    documentUuid: 'preview:no-source',
    documentName: 'No source selected',
  }
}

function encodePreviewKey(value: string): string {
  return encodeURIComponent(value).replace(/%/g, '_').slice(0, 240)
}
