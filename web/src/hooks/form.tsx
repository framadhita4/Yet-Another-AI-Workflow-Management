import { createFormHook } from '@tanstack/react-form'

import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/form/checkbox'
import { Input } from '#/components/ui/form/input'
import { Select } from '#/components/ui/form/select'
import { Textarea } from '#/components/ui/form/textarea'

import { fieldContext, formContext, useFormContext } from './form-context'

export const SubscribeButton = () => {
  const { Subscribe } = useFormContext()

  return (
    <Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" disabled={isSubmitting}>
          Submit
        </Button>
      )}
    </Subscribe>
  )
}

export const { useAppForm } = createFormHook({
  fieldComponents: {
    Input: Input,
    TextArea: Textarea,
    Select: Select,
    Checkbox: Checkbox,
  },
  formComponents: {
    SubscribeButton: SubscribeButton,
  },
  fieldContext,
  formContext,
})
