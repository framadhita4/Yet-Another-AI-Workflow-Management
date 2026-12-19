import type { Meta, StoryObj } from '@storybook/react-vite'

import { Textarea } from '#/components/ui/form/textarea'

const meta = {
  title: 'Form/Textarea',
  component: Textarea,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    placeholder: 'you@example.com',
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const WithDescription: Story = {
  args: {
    placeholder: 'Write something...',
    defaultValue: 'A short bio goes here.',
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const Required: Story = {
  args: {
    required: true,
    placeholder: 'Required message...',
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const WithError: Story = {
  args: {
    placeholder: 'Error state...',
    defaultValue: 'Invalid input',
    'aria-invalid': true,
    readOnly: true,
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const Disabled: Story = {
  args: {
    defaultValue: 'Cannot edit this',
    disabled: true,
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const NoLabel: Story = {
  args: {
    placeholder: 'Search...',
  },
  render: (args) => (
    <div className="w-72">
      <Textarea {...args} />
    </div>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-6">
      <Textarea placeholder="Enter text..." defaultValue="Hello!" />
      <Textarea
        placeholder="With default value"
        defaultValue="This textarea has a default value."
        rows={4}
      />
      <Textarea placeholder="Required field" required defaultValue="(required)" />
      <Textarea placeholder="Error state" defaultValue="Invalid input" aria-invalid readOnly />
      <Textarea placeholder="Disabled" defaultValue="Cannot edit this" disabled />
    </div>
  ),
}
