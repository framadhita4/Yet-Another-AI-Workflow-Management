import type { Meta, StoryObj } from '@storybook/react-vite'

import { Slider } from '#/components/ui/form/slider'

const meta = {
  title: 'Form/Slider',
  component: Slider,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Slider>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="w-64">
      <Slider defaultValue={[50]} />
    </div>
  ),
}

export const WithRange: Story = {
  render: () => (
    <div className="w-64">
      <Slider defaultValue={[20, 80]} min={0} max={100} />
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="w-64">
      <Slider defaultValue={[50]} disabled />
    </div>
  ),
}

export const Vertical: Story = {
  render: () => (
    <div className="h-64 w-6">
      <Slider orientation="vertical" defaultValue={[50]} />
    </div>
  ),
}
