import { useCallback, useState } from 'react'

import { createFileRoute } from '@tanstack/react-router'

import type { Edge } from '@xyflow/react'

import { ErrorState } from '#/components/ui/status-state/error-state'
import { LoadingState } from '#/components/ui/status-state/loading-state'
import type { WorkflowRfNode } from '#/lib/workflow/types/graph'
import useGetApp from '#/services/apps/useGetApp'
import useAppWorkflow from '#/services/workflows/useAppWorkflow'
import useUpdateWorkflow from '#/services/workflows/useUpdateWorkflow'

import WorkflowMetadataDialog from '../-components/workflow-metadata-dialog'
import WorkflowCanvas from './-components/workflow-canvas'

export const Route = createFileRoute('/_apps_workflow/apps/$apps_uuid/workflow/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { apps_uuid } = Route.useParams()
  const workflow = useAppWorkflow(apps_uuid)
  const app = useGetApp(apps_uuid)
  const updateWorkflow = useUpdateWorkflow()
  const [metadataDialogOpen, setMetadataDialogOpen] = useState(false)
  const workflowId = workflow.data?.uuid

  const handleSave = useCallback(
    async (nodes: Array<WorkflowRfNode>, edges: Array<Edge>) => {
      if (!workflowId) return
      await updateWorkflow.mutateAsync({
        appId: apps_uuid,
        workflowId,
        nodes,
        edges,
      })
    },
    [apps_uuid, workflowId, updateWorkflow],
  )

  if (workflow.isLoading || app.isLoading) {
    return (
      <LoadingState
        preset="canvas"
        title="Loading workflow…"
        description="Preparing your orchestration canvas."
        className="h-full min-h-0 flex-1"
      />
    )
  }

  if (workflow.isError || !workflow.data) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-6">
        <ErrorState
          title="Could not load workflow"
          description="Something went wrong while fetching this workflow. Refresh the page or try again in a moment."
          className="max-w-lg"
        />
      </div>
    )
  }

  const data = workflow.data
  const currentApp = app.data

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1">
      <WorkflowCanvas
        key={data.uuid}
        appId={apps_uuid}
        workflowId={data.uuid}
        workflowName={currentApp?.name ?? data.name}
        workflowIcon={currentApp?.icon}
        onEditMetadata={() => setMetadataDialogOpen(true)}
        initialNodes={data.nodes}
        initialEdges={data.edges}
        onSave={handleSave}
      />

      {currentApp && (
        <WorkflowMetadataDialog
          open={metadataDialogOpen}
          onOpenChange={setMetadataDialogOpen}
          app={currentApp}
        />
      )}
    </div>
  )
}
