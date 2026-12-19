import type * as React from 'react'

import type { LucideIcon } from 'lucide-react'
import type { Control, FieldValues, Path } from 'react-hook-form'

import type { BadgeProps } from '#/components/ui/badge'
import type { InferReactElementProps } from '#/lib/types/react'

type VariableSource = 'upstream' | 'global'
type VariableValueType = 'string' | 'number' | 'boolean' | 'object' | 'array'

interface VariableOption {
  id: string
  name: string
  source: VariableSource
  nodeId?: string
  nodeName?: string
  icon?: LucideIcon
  type?: VariableValueType
  description?: string
}

interface TooltipConfig {
  enabled?: boolean
  content?: React.ReactNode | ((variable: VariableOption) => React.ReactNode)
  showSource?: boolean
  showType?: boolean
  showNodeName?: boolean
}

interface VariableInputProps<T extends FieldValues = FieldValues> {
  value?: string
  onChange?: (value: string) => void
  variables: Array<VariableOption>
  placeholder?: string
  disabled?: boolean
  className?: string
  label?: string
  description?: string
  error?: string
  required?: boolean
  insertButtonLabel?: string
  hideInsertButton?: boolean
  customToolbar?: React.ReactNode
  rows?: number
  control?: Control<T>
  name?: Path<T>
}

interface VariableBadgeProps extends BadgeProps {
  variable: VariableOption
  tooltipConfig?: TooltipConfig
}

interface VariablePickerBaseProps {
  open: boolean
  variables: Array<VariableOption>
  query: string
  // selectedIndex: number
  onSelect: (variable: VariableOption) => void
  onOpenChange: (open: boolean) => void
  onQueryChange: (query: string) => void
  // onSelectedIndexChange: (index: number) => void
  trigger: React.ReactNode
}
/** Props spread onto the default `VariableBadge` anchor (`variable` is set by the picker). */
type VariablePickerBadgeSlotProps = Partial<Omit<VariableBadgeProps, 'variable'>>

type VariablePickerSlotPropsBundle<TTrigger extends React.ReactNode | undefined> =
  TTrigger extends React.ReactElement
    ? { trigger?: InferReactElementProps<TTrigger> }
    : TTrigger extends undefined
      ? { trigger?: VariablePickerBadgeSlotProps }
      : { trigger?: never }

interface VariablePickerProps<
  TTrigger extends React.ReactNode | undefined = React.ReactNode | undefined,
> extends Omit<
  VariablePickerBaseProps,
  'open' | 'onOpenChange' | 'query' | 'onQueryChange' | 'trigger'
> {
  trigger?: TTrigger
  variable?: VariableOption
  slotProps?: VariablePickerSlotPropsBundle<TTrigger>
}

type EditorSegment =
  | {
      type: 'text'
      value: string
    }
  | {
      type: 'variable'
      value: string
      variableId: string
    }

export type {
  EditorSegment,
  TooltipConfig,
  VariableBadgeProps,
  VariableInputProps,
  VariableOption,
  VariablePickerBadgeSlotProps,
  VariablePickerBaseProps,
  VariablePickerProps,
  VariableSource,
  VariableValueType,
}
