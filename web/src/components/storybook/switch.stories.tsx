import type { Meta, StoryObj } from '@storybook/react-vite'

import { Switch } from '#/components/ui/form/switch'

const meta = {
  title: 'Form/Switch',
  component: Switch,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Unchecked: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch />
      <span className="text-sm">Unchecked</span>
    </div>
  ),
}

export const Checked: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch defaultChecked />
      <span className="text-sm">Checked</span>
    </div>
  ),
}

export const Small: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch size="sm" defaultChecked />
      <span className="text-sm">Small</span>
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch defaultChecked disabled />
      <span className="text-sm">Disabled</span>
    </div>
  ),
}
