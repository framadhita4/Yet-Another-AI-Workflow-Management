import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '#/components/ui/button'
import { EmptyState } from '#/components/ui/status-state/empty-state'
import { ErrorState } from '#/components/ui/status-state/error-state'
import { LoadingState } from '#/components/ui/status-state/loading-state'

const meta = {
  title: 'UI/EmptyState',
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const NoData: Story = {
  render: () => (
    <div className="max-w-3xl">
      <EmptyState
        showDefaultIcon
        title="No apps yet"
        description="Create your first workflow app to start building orchestrations."
        primaryAction={<Button variant="secondary">Create App</Button>}
      />
    </div>
  ),
}

export const LoadingPanelStory: Story = {
  name: 'Loading (panel)',
  render: () => (
    <div className="max-w-3xl">
      <LoadingState title="Loading apps…" description="Fetching your workflow applications." />
    </div>
  ),
}

export const LoadingCardGrid: Story = {
  name: 'Loading (card grid)',
  render: () => (
    <div className="max-w-6xl">
      <LoadingState
        preset="card-grid"
        title="Loading apps…"
        description="Fetching your workflow applications."
        count={5}
      />
    </div>
  ),
}

export const LoadingInlineStory: Story = {
  name: 'Loading (inline)',
  render: () => <LoadingState preset="inline" title="Loading documents…" />,
}

export const LoadingCanvas: Story = {
  name: 'Loading (canvas)',
  render: () => (
    <div className="border-border h-[480px] w-full max-w-5xl border">
      <LoadingState
        preset="canvas"
        title="Loading workflow…"
        description="Preparing your orchestration canvas."
        className="h-full"
      />
    </div>
  ),
}

export const UserAction: Story = {
  render: () => (
    <div className="max-w-3xl">
      <EmptyState
        size="compact"
        align="start"
        title="No results found"
        description="Try adjusting your search terms or clearing filters to see more items."
      />
    </div>
  ),
}

export const Error: Story = {
  render: () => (
    <div className="max-w-3xl">
      <ErrorState
        title="Could not load data"
        description="A system issue prevented this content from loading. Refresh the page or try again in a moment."
        primaryAction={<Button variant="secondary">Retry</Button>}
        secondaryAction={
          <Button variant="link" className="h-auto p-0">
            View activity log
          </Button>
        }
      />
    </div>
  ),
}

export const CompactTile: Story = {
  render: () => (
    <div className="max-w-sm">
      <EmptyState
        size="compact"
        showDefaultIcon
        title="No documents yet"
        description="Upload a file to populate this collection."
      />
    </div>
  ),
}

export const InlineLayout: Story = {
  render: () => (
    <div className="max-w-3xl">
      <EmptyState
        layout="inline"
        showDefaultIcon
        title="Start by adding data assets"
        description="Data assets power your workflows. Add one to see it listed here."
        primaryAction={<Button variant="secondary">Add data asset</Button>}
      />
    </div>
  ),
}
