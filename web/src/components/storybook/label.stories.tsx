import type { Meta, StoryObj } from '@storybook/react-vite'

import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'

const meta = {
  title: 'Form/Label',
  component: Label,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="username">Username</Label>
      <Input id="username" placeholder="johndoe" defaultValue="johndoe" />
    </div>
  ),
}

export const WithCustomClassName: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="email" className="text-base font-semibold">
        Email
      </Label>
      <Input id="email" type="email" placeholder="you@example.com" />
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="disabled" className="opacity-50">
        Disabled field
      </Label>
      <Input id="disabled" placeholder="Can't edit this" disabled defaultValue="locked" />
    </div>
  ),
}
