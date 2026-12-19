import type { Meta, StoryObj } from '@storybook/react-vite'

import { Stepper } from '#/components/ui/stepper'

const meta = {
  title: 'UI/Stepper',
  component: Stepper,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

const steps = [
  { id: 1, label: 'Data Source' },
  { id: 2, label: 'Document Processing' },
  { id: 3, label: 'Execute & Finish' },
] as const

export const Step1: Story = {
  args: { steps: [...steps], activeStepId: 1 },
  render: () => <Stepper steps={[...steps]} activeStepId={1} />,
}

export const Step2: Story = {
  args: { steps: [...steps], activeStepId: 2 },
  render: () => <Stepper steps={[...steps]} activeStepId={2} />,
}

export const Step3: Story = {
  args: { steps: [...steps], activeStepId: 3 },
  render: () => <Stepper steps={[...steps]} activeStepId={3} />,
}
