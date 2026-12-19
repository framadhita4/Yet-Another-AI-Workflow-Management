import type { PortId } from './ids'

export type DataType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'json'
  | 'message'
  | 'embedding'
  | 'document'
  | 'unknown'

export interface HandlePort {
  id: PortId
  label: string
  dataType: DataType
  required?: boolean
}
