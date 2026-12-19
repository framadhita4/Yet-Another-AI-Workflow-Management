import type { FieldValues } from 'react-hook-form'

import type { SelectProps } from '#/components/ui/form/select'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'

import type { OperatorOption } from './-utils/condition-form.type'

const operatorOptions: Array<OperatorOption> = [
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not Equals' },
  { value: 'gt', label: 'Greater Than' },
  { value: 'gte', label: 'Greater Than or Equal To' },
  { value: 'lt', label: 'Less Than' },
  { value: 'lte', label: 'Less Than or Equal To' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Does Not Contain' },
  { value: 'starts_with', label: 'Starts With' },
  { value: 'ends_with', label: 'Ends With' },
  { value: 'is_empty', label: 'Is Empty' },
  { value: 'is_not_empty', label: 'Is Not Empty' },
]

interface ConditionOperatorSelectProps<T extends FieldValues> extends Omit<
  SelectProps<T>,
  'children'
> {}

function ConditionOperatorSelect<T extends FieldValues>({
  ...props
}: ConditionOperatorSelectProps<T>) {
  return (
    <Select {...props}>
      <SelectTrigger size="sm" className="h-fit! gap-0 border-0 bg-transparent! p-0 text-xs">
        <SelectValue className="text-xs">
          {operatorOptions.find((option) => option.value === props.value)?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {operatorOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default ConditionOperatorSelect
