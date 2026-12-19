import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { Button } from '#/components/ui/button'

const meta = {
  title: 'Form/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: { onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {
  args: {
    variant: 'default',
    children: 'Primary Button',
  },
}

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Secondary Button',
  },
}

export const Danger: Story = {
  args: {
    variant: 'destructive',
    children: 'Delete Account',
  },
}

export const Small: Story = {
  args: {
    size: 'xs',
    children: 'Small Button',
  },
}

export const Medium: Story = {
  args: {
    size: 'sm',
    children: 'Medium Button',
  },
}

export const Large: Story = {
  args: {
    size: 'lg',
    children: 'Large Button',
  },
}

export const Disabled: Story = {
  args: {
    variant: 'default',
    children: 'Disabled Button',
    disabled: true,
  },
}

export const NoRipple: Story = {
  args: {
    variant: 'default',
    children: 'No Ripple Button',
    disableRipple: true,
  },
}

export const Loading: Story = {
  args: {
    variant: 'default',
    children: 'Loading Button',
    isLoading: true,
  },
}
