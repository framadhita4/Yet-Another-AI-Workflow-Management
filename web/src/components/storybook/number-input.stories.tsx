import React, { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { NumberInput } from '#/components/ui/form/number-input'

const meta = {
  title: 'Form/NumberInput',
  component: NumberInput,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof NumberInput>

export default meta
type Story = StoryObj<typeof meta>

function Controlled(props: React.ComponentProps<typeof NumberInput>) {
  const [value, setValue] = useState<number | undefined>(props.value)
  return (
    <div className="w-64">
      <NumberInput {...props} value={value} onChange={setValue} />
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled label="Quantity" value={1} min={0} />,
}

export const WithRange: Story = {
  render: () => (
    <Controlled label="Age" value={25} min={0} max={120} description="Must be between 0 and 120." />
  ),
}

export const WithStep: Story = {
  render: () => (
    <Controlled label="Price" value={10.0} min={0} step={0.5} description="Increment by 0.50" />
  ),
}

export const WithError: Story = {
  render: () => (
    <div className="w-64">
      <NumberInput label="Stock" value={-5} min={0} error="Stock cannot be negative." />
    </div>
  ),
}

export const NoControls: Story = {
  render: () => (
    <Controlled
      label="Year"
      value={2026}
      min={1900}
      max={2100}
      showControls={false}
      description="Enter a year between 1900 and 2100."
    />
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="w-64">
      <NumberInput
        label="Max Seats"
        value={50}
        disabled
        description="Contact support to change this value."
      />
    </div>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-6">
      <Controlled label="Default" value={0} />
      <Controlled label="With range (0–10)" value={5} min={0} max={10} />
      <Controlled label="With description" value={3} description="How many items would you like?" />
      <div>
        <NumberInput label="With error" value={-1} error="Value must be 0 or more." />
      </div>
      <div>
        <NumberInput label="Disabled" value={42} disabled />
      </div>
    </div>
  ),
}
