/* eslint-disable react-hooks/rules-of-hooks */
import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '#/components/ui/button'
import { TextField } from '#/components/ui/form/text-input'
import {
  Dialog,
  DialogAction,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/layout/dialog'

const meta = {
  title: 'UI/Dialog',
  component: Dialog,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>Open Dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Profile</DialogTitle>
            <DialogDescription>
              This is a simple dialog component with a title and content area.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-foreground text-sm">
              Dialog content follows Carbon Design System principles with zero border radius and
              precise spacing using the 2x grid.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  },
}

export const WithFooter: Story = {
  render: () => {
    const [open, setOpen] = useState(false)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>Confirm Action</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Action</DialogTitle>
            <DialogDescription>
              Are you sure you want to proceed with this action?
            </DialogDescription>
          </DialogHeader>
          <DialogAction>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Confirm</Button>
          </DialogAction>
        </DialogContent>
      </Dialog>
    )
  },
}

export const FormDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(false)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>Create Account</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Account</DialogTitle>
            <DialogDescription>Enter your details to create a new account.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <TextField label="Email" type="email" placeholder="you@example.com" required />
            <TextField label="Password" type="password" placeholder="••••••••" required />
          </div>
          <DialogAction>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Create Account</Button>
          </DialogAction>
        </DialogContent>
      </Dialog>
    )
  },
}

export const Confirm: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete Account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you absolutely sure?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete your account and remove all
            your data from our servers.
          </DialogDescription>
        </DialogHeader>
        <DialogAction>
          <Button variant="outline">Cancel</Button>
          <Button variant="destructive">Delete Account</Button>
        </DialogAction>
      </DialogContent>
    </Dialog>
  ),
}

export const Scrollable: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Terms of Service</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Terms of Service</DialogTitle>
          <DialogDescription>Last updated: March 2026</DialogDescription>
        </DialogHeader>
        <div className="text-muted-foreground space-y-4 text-sm">
          {Array.from({ length: 8 }, (_, i) => (
            <p key={i}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
              incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
              exercitation ullamco laboris.
            </p>
          ))}
        </div>
        <DialogAction>
          <Button>I Accept</Button>
        </DialogAction>
      </DialogContent>
    </Dialog>
  ),
}
