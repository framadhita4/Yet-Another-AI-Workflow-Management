import type { Meta, StoryObj } from '@storybook/react-vite'

import { TextField } from '#/components/ui/form/text-input'

const meta = {
  title: 'Form/TextField',
  component: TextField,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    label: 'Email Address',
    placeholder: 'you@example.com',
    type: 'email',
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const WithDescription: Story = {
  args: {
    label: 'Username',
    placeholder: 'johndoe',
    description: 'This will be your public display name.',
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const Required: Story = {
  args: {
    label: 'Full Name',
    placeholder: 'John Doe',
    required: true,
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const WithError: Story = {
  args: {
    label: 'Password',
    type: 'password',
    value: '123',
    error: 'Password must be at least 8 characters.',
    readOnly: true,
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const Disabled: Story = {
  args: {
    label: 'Account ID',
    value: 'usr_8xjK3pQ',
    disabled: true,
    description: 'Your unique account identifier.',
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const NoLabel: Story = {
  args: {
    placeholder: 'Search...',
    type: 'search',
  },
  render: (args) => (
    <div className="w-72">
      <TextField {...args} />
    </div>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-6">
      <TextField label="Default" placeholder="Enter text..." />
      <TextField
        label="With description"
        placeholder="Enter text..."
        description="This is a helpful description."
      />
      <TextField label="Required" placeholder="Required field" required />
      <TextField
        label="With error"
        value="invalid@"
        error="Please enter a valid email address."
        readOnly
      />
      <TextField label="Disabled" value="Cannot edit this" disabled />
    </div>
  ),
}
