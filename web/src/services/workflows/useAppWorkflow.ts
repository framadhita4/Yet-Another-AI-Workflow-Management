import useListWorkflows from '#/services/workflows/useListWorkflows'

export default function useAppWorkflow(appId: string) {
  const query = useListWorkflows(appId)
  const workflow = query.data?.[0]

  return {
    ...query,
    data: workflow,
  }
}
