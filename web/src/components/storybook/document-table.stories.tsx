import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { KnowledgeDocumentDto } from '#/lib/types/knowledge.type'
import { DocumentTableView } from '#/routes/_apps/knowledge/$collection_uuid/-components/document-table-view'

const mockDocuments: Array<KnowledgeDocumentDto> = [
  {
    uuid: 'doc-1',
    collectionUuid: 'col-1',
    fileName: 'quarterly-report.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2_450_000,
    chunkCount: 42,
    status: 'ready',
    uploadedAt: '2026-05-10T08:30:00.000Z',
  },
  {
    uuid: 'doc-2',
    collectionUuid: 'col-1',
    fileName: 'product-specs.md',
    mimeType: 'text/markdown',
    sizeBytes: 18_400,
    chunkCount: 0,
    status: 'processing',
    uploadedAt: '2026-05-16T14:12:00.000Z',
  },
  {
    uuid: 'doc-3',
    collectionUuid: 'col-1',
    fileName: 'legacy-export.csv',
    mimeType: 'text/csv',
    sizeBytes: 890_000,
    chunkCount: 12,
    status: 'failed',
    errorMessage: 'Unsupported encoding',
    uploadedAt: '2026-05-15T09:00:00.000Z',
  },
]

const meta = {
  title: 'Knowledge/DocumentTable',
  component: DocumentTableView,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: {
    onDelete: fn(),
  },
} satisfies Meta<typeof DocumentTableView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    data: mockDocuments,
  },
}

export const Loading: Story = {
  args: {
    data: [],
    isLoading: true,
  },
}

export const Empty: Story = {
  args: {
    data: [],
  },
}

export const Error: Story = {
  args: {
    data: [],
    isError: true,
  },
}

export const Deleting: Story = {
  args: {
    data: mockDocuments,
    isDeleting: true,
  },
}
