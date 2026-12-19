import type { Meta, StoryObj } from '@storybook/react-vite'
import { SearchIcon } from 'lucide-react'

import { Input } from '#/components/ui/form/input'

const meta = {
  title: 'Form/Input',
  component: Input,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Text: Story = {
  render: () => (
    <div className="w-72">
      <Input placeholder="First name" defaultValue="John" />
    </div>
  ),
}

export const Email: Story = {
  render: () => (
    <div className="w-72">
      <Input type="email" placeholder="you@example.com" defaultValue="you@example.com" />
    </div>
  ),
}

export const Search: Story = {
  render: () => (
    <div className="w-72">
      <Input type="search" placeholder="Search..." defaultValue="YAWM" />
    </div>
  ),
}

export const Password: Story = {
  render: () => (
    <div className="w-72">
      <Input type="password" placeholder="Password" defaultValue="••••••••" />
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="w-72">
      <Input placeholder="Disabled input" disabled defaultValue="Can't edit" />
    </div>
  ),
}

export const WithStartAdornment: Story = {
  render: () => (
    <div className="w-72">
      <Input placeholder="Search..." startAdornment={<SearchIcon className="size-4" />} />
    </div>
  ),
}

export const WithEndAdornment: Story = {
  render: () => (
    <div className="w-72">
      <Input placeholder="Amount" endAdornment={<span className="text-xs">USD</span>} />
    </div>
  ),
}
