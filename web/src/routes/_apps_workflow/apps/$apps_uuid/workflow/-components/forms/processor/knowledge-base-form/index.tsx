import { Link } from '@tanstack/react-router'

import { AutoComplete } from '#/components/ui/form/autocomplete'
import { NumberInput } from '#/components/ui/form/number-input'
import type { KnowledgeBaseNodeData } from '#/lib/workflow/types/nodes/processor'
import useListCollections from '#/services/knowledge/useListCollections'

import { useNodeForm } from '../../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../../types'

export function KnowledgeBaseForm({
  nodeId,
  nodeData: d,
  updateNodeData,
}: NodeConfigFormProps<KnowledgeBaseNodeData>) {
  const { control, setValue, getValues } = useNodeForm<KnowledgeBaseNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: d.parameters,
  })

  const { data: collections, isLoading: collectionsLoading } = useListCollections()

  function handleCollectionChange(nextId: string) {
    const selected = collections?.find((c) => c.uuid === nextId)
    const retrieval = selected?.ragConfig.retrieval

    setValue('collectionId', nextId)
    if (selected) {
      setValue('collectionName', selected.name)
    }

    // Only seed retrieval defaults if the node hasn't been configured yet
    const currentCollectionId = getValues('collectionId')
    if (currentCollectionId === '' && retrieval) {
      setValue('topK', retrieval.topK)
      if (retrieval.scoreThresholdEnabled) {
        setValue('similarityThreshold', retrieval.scoreThreshold)
      }
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <AutoComplete
          label="Collection"
          control={control}
          name="collectionId"
          onChange={handleCollectionChange}
          disabled={collectionsLoading}
          options={(collections ?? []).map((c) => ({
            label: c.name,
            value: c.uuid,
          }))}
        />

        <div className="text-xs text-(--sea-ink-soft)">
          Manage collections in{' '}
          <Link to="/knowledge" className="text-primary hover:underline">
            Knowledge
          </Link>
          .
        </div>
      </div>
      <NumberInput control={control} name="topK" label="Top K" min={1} step={1} />
      <NumberInput
        control={control}
        name="similarityThreshold"
        label="Similarity threshold"
        min={0}
        max={1}
        step={0.01}
        showControls={false}
      />
    </>
  )
}
