import type { Meta, StoryObj } from '@storybook/react-vite'

import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'

const meta = {
  title: 'UI/Alert',
  component: Alert,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="w-[560px]">
      <Alert>
        <div className="grid gap-1">
          <AlertTitle>Heads up</AlertTitle>
          <AlertDescription>
            This is a Carbon-styled alert using shadcn-style primitives.
          </AlertDescription>
        </div>
      </Alert>
    </div>
  ),
}

export const Variants: Story = {
  render: () => (
    <div className="grid w-[560px] gap-4">
      <Alert variant="info">
        <div className="grid gap-1">
          <AlertTitle>Info</AlertTitle>
          <AlertDescription>Use for neutral status updates and guidance.</AlertDescription>
        </div>
      </Alert>

      <Alert variant="success">
        <div className="grid gap-1">
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>The operation completed successfully.</AlertDescription>
        </div>
      </Alert>

      <Alert variant="warning">
        <div className="grid gap-1">
          <AlertTitle>Warning</AlertTitle>
          <AlertDescription>Review this before proceeding.</AlertDescription>
        </div>
      </Alert>

      <Alert variant="destructive">
        <div className="grid gap-1">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Something went wrong. Try again or contact support.</AlertDescription>
        </div>
      </Alert>
    </div>
  ),
}
