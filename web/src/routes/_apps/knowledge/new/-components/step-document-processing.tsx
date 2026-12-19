import { useFormContext } from 'react-hook-form'

import { TextField } from '#/components/ui/form/text-input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import EmbeddingModelSection from '#/routes/_apps/knowledge/new/-components/embedding-model-section'
import IndexMethodSection from '#/routes/_apps/knowledge/new/-components/index-method-section'
import RetrievalSettingSection from '#/routes/_apps/knowledge/new/-components/retrieval-setting-section'

import type { KnowledgeFormType } from '../-utils/knowledge.schema'
import ChunkSettingsSection from './chunk-settings-section'

type Props = {
  onPreview?: () => void
  isPreviewLoading?: boolean
}

export default function StepDocumentProcessing({ onPreview, isPreviewLoading }: Props) {
  const form = useFormContext<KnowledgeFormType>()
  const state = form.watch()

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-normal">General</CardTitle>
          <CardDescription>
            Configure the document processing settings for your knowledge base.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Name"
              value={state.name}
              onChange={(e) => form.setValue('name', e.target.value, { shouldDirty: true })}
              required
            />
            <TextField
              label="Description"
              value={state.description}
              onChange={(e) => form.setValue('description', e.target.value, { shouldDirty: true })}
            />
          </div>
        </CardContent>
      </Card>

      <ChunkSettingsSection onPreview={onPreview} isPreviewLoading={isPreviewLoading} />
      <IndexMethodSection />
      <EmbeddingModelSection />
      <RetrievalSettingSection />
    </div>
  )
}
