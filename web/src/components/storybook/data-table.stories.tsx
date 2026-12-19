import type { ColumnDef } from '@tanstack/react-table'
import { createColumnHelper } from '@tanstack/react-table'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { Badge } from '#/components/ui/badge'
import { DataTable } from '#/components/ui/data-table'
import type { KnowledgeDocumentDto } from '#/lib/types/knowledge.type'
import { createDocumentTableColumns } from '#/routes/_apps/knowledge/$collection_uuid/-components/document-table-columns'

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

type Person = { id: string; name: string; role: string; status: 'active' | 'invited' }

const people: Array<Person> = [
  { id: '1', name: 'Alex Chen', role: 'Engineer', status: 'active' },
  { id: '2', name: 'Sam Rivera', role: 'Designer', status: 'invited' },
  { id: '3', name: 'Jordan Lee', role: 'PM', status: 'active' },
]

const personHelper = createColumnHelper<Person>()
const personColumns = [
  personHelper.accessor('name', { header: 'Name' }),
  personHelper.accessor('role', { header: 'Role' }),
  personHelper.accessor('status', {
    header: 'Status',
    cell: ({ getValue }) => (
      <Badge variant={getValue() === 'active' ? 'secondary' : 'outline'}>{getValue()}</Badge>
    ),
  }),
] as Array<ColumnDef<Person, unknown>>

const meta = {
  title: 'UI/DataTable',
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  render: () => (
    <div className="max-w-3xl">
      <DataTable columns={personColumns} data={people} getRowId={(row) => row.id} />
    </div>
  ),
}

export const Loading: Story = {
  render: () => (
    <div className="max-w-3xl">
      <DataTable
        columns={personColumns}
        data={[] as Array<Person>}
        isLoading
        loadingRowCount={4}
        getRowId={(row) => row.id}
      />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <div className="max-w-3xl">
      <DataTable
        columns={personColumns}
        data={[] as Array<Person>}
        emptyMessage="No team members found."
      />
    </div>
  ),
}

export const Error: Story = {
  render: () => (
    <div className="max-w-3xl">
      <DataTable
        columns={personColumns}
        data={[] as Array<Person>}
        isError
        errorMessage="Could not load team members."
      />
    </div>
  ),
}

export const DocumentColumns: Story = {
  render: () => (
    <div className="max-w-5xl">
      <DataTable
        columns={createDocumentTableColumns({ onDelete: fn(), isDeleting: false })}
        data={mockDocuments}
        getRowId={(row) => row.uuid}
      />
    </div>
  ),
}
