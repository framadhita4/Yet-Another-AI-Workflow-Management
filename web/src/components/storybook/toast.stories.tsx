import type { Meta, StoryObj } from '@storybook/react-vite'

import { Toaster } from '#/components/Toaster'
import { Button } from '#/components/ui/button'
import { Toast } from '#/components/ui/toast'
import { toast } from '#/lib/toast'

const meta = {
  title: 'UI/Toast',
  component: Toast,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Toast>

export default meta
type Story = StoryObj<typeof meta>

export const Variants: Story = {
  render: () => (
    <div className="grid w-[560px] gap-3">
      <Toast title="Default" description="A short message for the user." onClose={() => {}} />
      <Toast
        variant="info"
        title="Info"
        description="Useful context and guidance."
        onClose={() => {}}
      />
      <Toast
        variant="success"
        title="Success"
        description="Your changes have been saved."
        onClose={() => {}}
      />
      <Toast
        variant="warning"
        title="Warning"
        description="Double check before continuing."
        onClose={() => {}}
      />
      <Toast
        variant="destructive"
        title="Error"
        description="Something went wrong. Try again."
        onClose={() => {}}
      />
      <Toast
        variant="loading"
        title="Processing"
        description="Synchronizing changes with server..."
      />
      <Toast
        variant="default"
        title="Actionable Toast"
        description="A new update is ready to install."
        action={
          <Button size="xs" variant="outline" onClick={() => {}}>
            Update now
          </Button>
        }
        onClose={() => {}}
      />
    </div>
  ),
}

export const Triggered: Story = {
  render: () => (
    <div className="grid gap-3">
      <Toaster />
      <div className="text-sm text-(--sea-ink-soft)">
        Trigger smooth toasts powered by react-hot-toast with custom system design styling.
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            toast({ variant: 'success', title: 'Saved', description: 'Profile updated.' })
          }
        >
          Legacy object syntax
        </Button>
        <Button
          onClick={() =>
            toast.success({
              title: 'Success toast',
              description: 'Created successfully using toast.success()',
            })
          }
        >
          toast.success()
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.error({
              title: 'Request failed',
              description: 'Could not connect to service.',
            })
          }
        >
          toast.error()
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            const promise = new Promise((resolve, reject) => {
              setTimeout(() => (Math.random() > 0.5 ? resolve('done') : reject('err')), 2000)
            })
            toast.promise(promise, {
              loading: 'Saving changes...',
              success: 'Changes saved successfully!',
              error: 'Failed to save changes.',
            })
          }}
        >
          toast.promise()
        </Button>
      </div>
    </div>
  ),
}
