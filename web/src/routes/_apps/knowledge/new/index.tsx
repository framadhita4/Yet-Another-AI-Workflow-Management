import { useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon } from 'lucide-react'
import type { Resolver } from 'react-hook-form'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { Typography } from '#/components/ui/typography'
import TAGS from '#/constant'
import type { DocumentIngestProgress } from '#/lib/types/knowledge.type'
import { uid } from '#/lib/utils/shared'
import StepDataSource from '#/routes/_apps/knowledge/new/-components/step-data-source'
import StepDocumentProcessing from '#/routes/_apps/knowledge/new/-components/step-document-processing'
import StepExecuteFinish from '#/routes/_apps/knowledge/new/-components/step-execute-finish'
import type { WizardStep } from '#/routes/_apps/knowledge/new/-components/wizard-stepper'
import WizardStepper from '#/routes/_apps/knowledge/new/-components/wizard-stepper'
import useAddDocument from '#/services/knowledge/useAddDocument'
import useCreateCollection from '#/services/knowledge/useCreateCollection'
import usePreviewChunks from '#/services/knowledge/usePreviewChunks'
import waitForDocumentIngestion from '#/services/knowledge/waitForDocumentIngestion'
import useUploadFile from '#/services/uploads/useUploadFile'

import OpenAiKnowledgeWarning from '../-components/open-ai-knowledge-warning'
import PreviewPane from './-components/preview-pane'
import type {
  DataSourceFormType as SchemaDataSource,
  KnowledgeFormType,
} from './-utils/knowledge.schema'
import { initialKnowledgeForm, knowledgeFormSchema } from './-utils/knowledge.schema'
import { getPreviewDocumentReference } from './-utils/preview-source'

export type DataSource = SchemaDataSource
export type DocumentProcessingState = KnowledgeFormType
type PreviewSource = { sourceKind: 'text'; text: string } | { sourceKind: 'file'; fileUuid: string }

function dataSourceHasContent(dataSource: DataSource): boolean {
  if (dataSource.kind === 'files') return dataSource.files.length > 0
  if (dataSource.kind === 'text') return dataSource.content.trim().length > 0
  return false
}

export const Route = createFileRoute('/_apps/knowledge/new/')({
  component: RouteComponent,
})

function RouteComponent() {
  const qc = useQueryClient()
  const router = useRouter()

  const [step, setStep] = useState<WizardStep>(1)

  const form = useForm<KnowledgeFormType>({
    resolver: zodResolver(knowledgeFormSchema) as Resolver<KnowledgeFormType>,
    defaultValues: initialKnowledgeForm,
  })

  const state = useWatch({
    control: form.control,
    defaultValue: initialKnowledgeForm,
  }) as KnowledgeFormType

  const resultChunks = useWatch({
    control: form.control,
    name: 'result_chunks',
  })

  const estimatedChunkCount = useWatch({
    control: form.control,
    name: 'estimated_chunk_count',
  })

  const [isSaving, setIsSaving] = useState(false)
  const [createdCollectionUuid, setCreatedCollectionUuid] = useState<string | null>(null)
  const [ingestProgress, setIngestProgress] = useState<Array<DocumentIngestProgress> | null>(null)

  const { mutateAsync: uploadFileMutation, isPending: isUploadingFiles } = useUploadFile()
  const { mutateAsync: previewChunksMutation, isPending: isPreviewLoading } = usePreviewChunks()
  const { mutateAsync: createCollectionMutation } = useCreateCollection()
  const { mutateAsync: addDocumentMutation } = useAddDocument()

  const canAdvanceFromStep1 = dataSourceHasContent(state.dataSource)
  const canAdvanceFromStep2 = state.name.trim().length > 0
  const canAdvance =
    (step === 1 && canAdvanceFromStep1) || (step === 2 && canAdvanceFromStep2) || step === 3
  const allDone =
    ingestProgress !== null &&
    ingestProgress.every((p) => p.status === 'ready' || p.status === 'failed')

  async function handlePreview() {
    if (isPreviewLoading) return

    try {
      const source: PreviewSource | null =
        state.dataSource.kind === 'text'
          ? {
              sourceKind: 'text',
              text: state.dataSource.content,
            }
          : state.dataSource.kind === 'files'
            ? state.dataSource.files[0]?.upload?.uuid
              ? {
                  sourceKind: 'file',
                  fileUuid: state.dataSource.files[0].upload.uuid,
                }
              : null
            : null

      if (source === null || (source.sourceKind === 'text' && !source.text.trim())) {
        form.setValue('result_chunks', [])
        return
      }

      const previewResult = await previewChunksMutation({
        ...source,
        mode: state.chunking.mode,
        maxChunkLength: state.chunking.maxChunkLength,
        delimiter: state.chunking.delimiter,
        separators: state.chunking.separators,
        chunkOverlap: state.chunking.chunkOverlap,
        parentChunkSize: state.chunking.parentChunkSize,
        parentChunkOverlap: state.chunking.parentChunkOverlap,
        childChunkSize: state.chunking.childChunkSize,
        childChunkOverlap: state.chunking.childChunkOverlap,
        replaceConsecutiveSpaces: state.chunking.replaceConsecutiveSpaces,
        removeUrlsAndEmails: state.chunking.removeUrlsAndEmails,
        preserveStructure: state.chunking.preserveStructure,
      })

      const { documentUuid, documentName } = getPreviewDocumentReference(state.dataSource)
      const chunks = previewResult.chunks.map((item, i) => {
        if (item.kind === 'text') {
          return {
            uuid: uid('prev'),
            documentUuid,
            documentName,
            ordinal: i + 1,
            content: item.content,
          }
        }
        return {
          uuid: uid('prev'),
          documentUuid,
          documentName,
          ordinal: i + 1,
          content: item.parent,
          parentChildGroup: { parent: item.parent, children: item.children },
        }
      })

      form.setValue('result_chunks', chunks)
      form.setValue('estimated_chunk_count', previewResult.estimated_chunk_total)
    } catch {
      form.setValue('result_chunks', [])
      form.setValue('estimated_chunk_count', undefined)
    }
  }

  async function saveAndProcess() {
    if (isSaving) return
    setIsSaving(true)
    setIngestProgress(null)
    try {
      const ragConfig = {
        chunking: {
          mode: state.chunking.mode,
          delimiter: state.chunking.delimiter,
          separators: state.chunking.separators,
          maxChunkLength: state.chunking.maxChunkLength,
          chunkOverlap: state.chunking.chunkOverlap,
          parentChunkSize: state.chunking.parentChunkSize,
          parentChunkOverlap: state.chunking.parentChunkOverlap,
          childChunkSize: state.chunking.childChunkSize,
          childChunkOverlap: state.chunking.childChunkOverlap,
          preserveStructure: state.chunking.preserveStructure,
          replaceConsecutiveSpaces: state.chunking.replaceConsecutiveSpaces,
          removeUrlsAndEmails: state.chunking.removeUrlsAndEmails,
        },
        indexing: {
          method: state.indexing.method,
          contextualRetrieval: state.indexing.contextualRetrieval,
          extractKeywords: state.indexing.extractKeywords,
          embeddingProvider: state.indexing.embeddingProvider,
          embeddingModel: state.indexing.embeddingModel,
          normalizeEmbeddings: state.indexing.normalizeEmbeddings,
          embeddingDimensions: state.indexing.embeddingDimensions ?? undefined,
        },
        retrieval: {
          method: state.retrieval.method,
          topK: state.retrieval.topK,
          hybridAlpha: state.retrieval.hybridAlpha,
          scoreThresholdEnabled: false,
          scoreThreshold: 0.5,
          rerankEnabled: state.retrieval.rerankEnabled,
          rerankModel: state.retrieval.rerankModel,
          rerankTopN: state.retrieval.rerankTopN,
          hydeEnabled: false,
          multiQueryEnabled: false,
          multiQueryExpansions: 3,
        },
      }

      const collection = await createCollectionMutation({
        name: state.name,
        description: state.description || undefined,
        ragConfig,
      })
      setCreatedCollectionUuid(collection.uuid)
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })

      const sources: Array<{
        id: string
        name: string
        mimeType: string
        sizeBytes: number
        tempFileUuid: string
      }> =
        state.dataSource.kind === 'files'
          ? await Promise.all(
              state.dataSource.files.map(async (item) => {
                const upload = item.upload ?? (await uploadFileMutation(item.file))
                return {
                  id: uid('ingest'),
                  name: upload.fileName,
                  mimeType: upload.mimeType,
                  sizeBytes: upload.sizeBytes,
                  tempFileUuid: upload.uuid,
                }
              }),
            )
          : state.dataSource.kind === 'text'
            ? await (async () => {
                const textSource = state.dataSource
                if (textSource.kind !== 'text') return []
                const name = textSource.title.trim() || 'Pasted text.txt'
                const file = new File([textSource.content], name, { type: 'text/plain' })
                const upload = await uploadFileMutation(file)
                return [
                  {
                    id: uid('ingest'),
                    name,
                    mimeType: upload.mimeType,
                    sizeBytes: upload.sizeBytes,
                    tempFileUuid: upload.uuid,
                  },
                ]
              })()
            : []

      if (sources.length === 0) {
        setIngestProgress([])
      } else {
        const progress: Array<DocumentIngestProgress> = sources.map((source) => ({
          id: source.id,
          name: source.name,
          status: 'queued',
          chunkCount: 0,
        }))

        setIngestProgress([...progress])

        for (let i = 0; i < sources.length; i += 1) {
          const source = sources[i]
          progress[i] = { ...progress[i], status: 'chunking' }
          setIngestProgress([...progress])

          const document = await addDocumentMutation({
            collectionUuid: collection.uuid,
            fileName: source.name,
            mimeType: source.mimeType,
            sizeBytes: source.sizeBytes,
            tempFileUuid: source.tempFileUuid,
          })
          const ingestedDocument = await waitForDocumentIngestion(collection.uuid, document.uuid)

          progress[i] = {
            ...progress[i],
            status: ingestedDocument.status === 'ready' ? 'ready' : 'failed',
            chunkCount: ingestedDocument.chunkCount,
            error: ingestedDocument.errorMessage,
          }
          setIngestProgress([...progress])
        }
      }

      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, collection.uuid, TAGS.DOCUMENTS] })
    } catch {
      // Mutation errors are notified via service toast
    } finally {
      setIsSaving(false)
    }
  }

  async function uploadSelectedFiles() {
    if (state.dataSource.kind !== 'files') return

    const uploadedFiles = await Promise.all(
      state.dataSource.files.map(async (item) => {
        if (item.upload) return item
        return {
          ...item,
          upload: await uploadFileMutation(item.file),
        }
      }),
    )

    form.setValue('dataSource', { kind: 'files', files: uploadedFiles }, { shouldDirty: true })
  }

  async function handleNext() {
    if (isUploadingFiles) return

    if (step < 3) {
      if (step === 1 && state.dataSource.kind === 'files') {
        try {
          await uploadSelectedFiles()
          form.setValue('result_chunks', [])
          form.setValue('estimated_chunk_count', undefined)
        } catch {
          return
        }
      }
      setStep((s) => (s + 1) as WizardStep)
    } else {
      void saveAndProcess()
    }
  }

  function handlePrev() {
    if (step > 1) setStep((s) => (s - 1) as WizardStep)
  }

  async function handleOpenCollection() {
    if (createdCollectionUuid) {
      await router.navigate({
        to: '/knowledge/$collection_uuid',
        params: { collection_uuid: createdCollectionUuid },
      })
    } else {
      await router.navigate({ to: '/knowledge' })
    }
  }

  return (
    <FormProvider {...form}>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/knowledge" className="text-xs text-(--sea-ink-soft) hover:underline">
              <Button
                variant="ghost"
                color="secondary"
                size="xs"
                className="inline-flex items-center gap-1"
              >
                <ChevronLeftIcon className="size-4" />
                Knowledge
              </Button>
            </Link>
            <div className="h-6 border-l border-(--border)" />
            <Typography variant="body1" className="font-semibold">
              Create collection
            </Typography>
          </div>

          <WizardStepper activeStep={step} />
        </div>

        <OpenAiKnowledgeWarning />

        <section className="min-h-0 flex-1 gap-3 overflow-hidden lg:flex">
          <div className="flex min-h-0 w-full flex-col overflow-y-auto pr-4 2xl:w-5/12">
            {step === 1 ? (
              <StepDataSource />
            ) : step === 2 ? (
              <StepDocumentProcessing
                onPreview={() => void handlePreview()}
                isPreviewLoading={isPreviewLoading}
              />
            ) : (
              <StepExecuteFinish
                state={state}
                isSaving={isSaving}
                ingestProgress={ingestProgress}
                createdCollectionUuid={createdCollectionUuid}
                onOpenCollection={handleOpenCollection}
              />
            )}

            <div className="mt-6 flex w-full gap-1">
              <Button
                variant="secondary"
                size="xl"
                className="w-1/2 justify-between"
                disabled={step === 1 || isSaving || isUploadingFiles}
                onClick={handlePrev}
                endIcon={<ArrowLeftIcon className="size-4" />}
              >
                Previous step
              </Button>

              <div className="flex w-full items-center gap-2">
                {step < 3 ? (
                  <Button
                    onClick={() => void handleNext()}
                    className="w-full justify-between"
                    size="xl"
                    disabled={!canAdvance || isUploadingFiles}
                    endIcon={<ArrowRightIcon className="size-4" />}
                  >
                    {isUploadingFiles ? 'Uploading files…' : 'Next step'}
                  </Button>
                ) : allDone ? (
                  <Button onClick={handleOpenCollection} className="w-full" size="xl">
                    Open collection
                  </Button>
                ) : (
                  <Button
                    disabled={isSaving || ingestProgress !== null}
                    onClick={() => void handleNext()}
                    className="w-full"
                    size="xl"
                  >
                    {isSaving ? 'Processing…' : 'Save & Process'}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <aside className="h-full min-h-0 w-full 2xl:w-7/12">
            <PreviewPane
              chunks={resultChunks}
              isLoading={isPreviewLoading}
              step={step}
              ingestProgress={ingestProgress}
              estimatedChunkCount={estimatedChunkCount}
            />
          </aside>
        </section>
      </div>
    </FormProvider>
  )
}
