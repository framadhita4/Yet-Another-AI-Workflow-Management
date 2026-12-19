import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { FileDropzone } from '#/components/ui/form/file-dropzone'

const meta = {
  title: 'Form/FileDropzone',
  component: FileDropzone,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof FileDropzone>

export default meta
type Story = StoryObj<typeof meta>

function Controlled(props: Omit<React.ComponentProps<typeof FileDropzone>, 'value' | 'onChange'>) {
  const [files, setFiles] = useState<Array<File>>([])
  return (
    <div className="w-96">
      <FileDropzone {...props} value={files} onChange={setFiles} />
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled label="Upload File" />,
}

export const MultipleFiles: Story = {
  render: () => (
    <Controlled
      label="Upload Documents"
      multiple
      description="You can upload multiple files at once."
    />
  ),
}

export const ImagesOnly: Story = {
  render: () => (
    <Controlled
      label="Profile Picture"
      accept="image/png, image/jpeg, image/webp"
      description="PNG, JPEG or WebP up to 5 MB."
      maxSize={5 * 1024 * 1024}
    />
  ),
}

export const WithMaxSize: Story = {
  render: () => (
    <Controlled
      label="Attachment"
      maxSize={2 * 1024 * 1024}
      description="Maximum file size: 2 MB."
    />
  ),
}

export const WithError: Story = {
  render: () => (
    <div className="w-96">
      <FileDropzone
        label="Required Document"
        value={[]}
        onChange={() => {}}
        error="Please upload a file to continue."
        required
      />
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="w-96">
      <FileDropzone
        label="Upload (Locked)"
        value={[]}
        onChange={() => {}}
        disabled
        description="File uploads are currently disabled."
      />
    </div>
  ),
}
