import type { Meta, StoryObj } from '@storybook/react-vite'

import { Spinner } from '../ui/spinner'

const meta: Meta<typeof Spinner> = {
  title: 'UI/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['xs', 'sm', 'default', 'lg', 'xl'],
    },
    color: {
      control: 'select',
      options: ['default', 'primary', 'secondary', 'white', 'inherit'],
    },
    label: {
      control: 'text',
    },
    fullPage: {
      control: 'boolean',
    },
  },
}

export default meta
type Story = StoryObj<typeof Spinner>

export const Default: Story = {
  args: {
    size: 'default',
    color: 'default',
  },
}

export const Primary: Story = {
  args: {
    size: 'default',
    color: 'primary',
  },
}

export const Small: Story = {
  args: {
    size: 'sm',
    color: 'primary',
  },
}

export const Large: Story = {
  args: {
    size: 'lg',
    color: 'primary',
  },
}

export const WithLabel: Story = {
  args: {
    size: 'default',
    color: 'primary',
    label: 'Processing...',
  },
}

export const FullPage: Story = {
  args: {
    size: 'xl',
    color: 'primary',
    label: 'Loading workspace...',
    fullPage: true,
  },
}
