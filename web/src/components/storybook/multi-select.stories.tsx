import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import type { MultiSelectOption } from '#/components/ui/form/multi-select'
import { MultiSelect } from '#/components/ui/form/multi-select'

const FRUITS: Array<MultiSelectOption> = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
  { value: 'elderberry', label: 'Elderberry' },
  { value: 'fig', label: 'Fig' },
  { value: 'grape', label: 'Grape' },
]

const TECH_STACK: Array<MultiSelectOption> = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'angular', label: 'Angular' },
  { value: 'solid', label: 'SolidJS' },
  { value: 'qwik', label: 'Qwik' },
  { value: 'astro', label: 'Astro' },
  { value: 'next', label: 'Next.js' },
  { value: 'remix', label: 'Remix' },
]

const meta = {
  title: 'Form/MultiSelect',
  component: MultiSelect,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    options: FRUITS,
  },
} satisfies Meta<typeof MultiSelect>

export default meta
type Story = StoryObj<typeof meta>

function Controlled(
  props: Omit<React.ComponentProps<typeof MultiSelect>, 'onChange'> & {
    initialValue?: Array<string>
  },
) {
  const [value, setValue] = useState<Array<string>>(props.initialValue ?? props.value ?? [])
  return (
    <div className="w-80">
      <MultiSelect {...props} value={value} onChange={setValue} />
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled options={FRUITS} label="Favourite Fruits" />,
}

export const WithInitialValue: Story = {
  render: () => (
    <Controlled options={FRUITS} label="Favourite Fruits" initialValue={['apple', 'cherry']} />
  ),
}

export const WithDescription: Story = {
  render: () => (
    <Controlled
      options={TECH_STACK}
      label="Tech Stack"
      description="Select all frameworks you are comfortable with."
    />
  ),
}

export const WithMaxSelection: Story = {
  render: () => (
    <Controlled
      options={TECH_STACK}
      label="Top 3 Frameworks"
      maxSelected={3}
      description="Choose up to 3 options."
    />
  ),
}

export const WithError: Story = {
  render: () => (
    <div className="w-80">
      <MultiSelect
        options={FRUITS}
        label="Required Fruits"
        value={[]}
        onChange={() => {}}
        error="Please select at least one fruit."
        required
      />
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="w-80">
      <MultiSelect
        options={FRUITS}
        label="Fruits"
        value={['apple', 'grape']}
        onChange={() => {}}
        disabled
        description="Selection is locked."
      />
    </div>
  ),
}
