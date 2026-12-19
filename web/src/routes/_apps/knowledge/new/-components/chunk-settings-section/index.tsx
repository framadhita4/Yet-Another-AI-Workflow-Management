import {
  EyeIcon,
  LayersIcon,
  NetworkIcon,
  RefreshCcwIcon,
  SeparatorVerticalIcon,
} from 'lucide-react'
import type { FieldPath, FieldPathValue } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import { NumberInput } from '#/components/ui/form/number-input'
import { TextField } from '#/components/ui/form/text-input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import { Typography } from '#/components/ui/typography'
import type { ChunkMode } from '#/lib/types/knowledge.type'

import type { KnowledgeFormType } from '../../-utils/knowledge.schema'
import { DEFAULT_CHUNKING } from '../../-utils/knowledge.schema'
import ChunkModeCard from './chunk-mode-card'
import ChunkPreProcessing from './chunk-pre-processing'
import RecursiveSeparatorsField from './recursive-separators-field'

type Props = {
  onPreview?: () => void
  isPreviewLoading?: boolean
}

const CHUNK_MODES: Array<{
  mode: ChunkMode
  title: string
  description: string
  icon: React.ElementType
}> = [
  {
    mode: 'general',
    title: 'General',
    description: `This strategy is best for unstructured plain-text or simple notes where the layout isn't important. It provides a fast, stable baseline for quick searches across consistent data. You should avoid using this for technical documentation or manuals, as it can cut sentences in half and separate headers from their relevant paragraphs, leading to fragmented answers.`,
    icon: SeparatorVerticalIcon,
  },
  {
    mode: 'recursive',
    title: 'Recursive',
    description: `This is the ideal choice for structured files like Markdown, code, or organized reports because it respects headers and logical sections. It ensures that specific instructions or code blocks stay intact for the AI to read. You should avoid this for messy or poorly formatted text, as irregular spacing can cause the chunks to vary wildly in size, making retrieval inconsistent.`,
    icon: NetworkIcon,
  },

  {
    mode: 'parent_child',
    title: 'Parent / Child',
    description: `This is best for dense, detail-heavy documents where a specific fact might be buried in a long explanation. It allows the system to find tiny details while still providing the AI with the full surrounding context. You should avoid this for very short documents or simple lists, as the added complexity of managing multiple layers of chunks will slow down your system without providing any extra accuracy.`,
    icon: LayersIcon,
  },
]

export default function ChunkSettingsSection({ onPreview, isPreviewLoading }: Props) {
  const { control, reset, watch, setValue } = useFormContext<KnowledgeFormType>()
  const value = watch()

  const update = <TFieldName extends FieldPath<KnowledgeFormType>>(
    key: TFieldName,
    next: FieldPathValue<KnowledgeFormType, TFieldName>,
  ) => {
    setValue(key, next, { shouldDirty: true })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal">Chunk Settings</CardTitle>
        <CardDescription>
          Configure the chunking settings for your knowledge base. Choose the mode you want to use
          to chunk your documents.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {CHUNK_MODES.map(({ mode, title, description, icon }) => (
              <ChunkModeCard
                key={mode}
                title={title}
                description={description}
                active={value.chunking.mode === mode}
                Icon={icon}
                onClick={() => update('chunking.mode', mode)}
              />
            ))}
          </div>

          {(value.chunking.mode === 'general' || value.chunking.mode === 'recursive') && (
            <div className="flex flex-col gap-6">
              <div className="flex gap-4">
                {value.chunking.mode === 'general' && (
                  <TextField
                    label="Delimiter"
                    containerClassName="w-full"
                    control={control}
                    name="chunking.delimiter"
                  />
                )}
                <NumberInput
                  label="Max chunk length"
                  containerClassName="w-full"
                  control={control}
                  name="chunking.maxChunkLength"
                  min={128}
                  step={64}
                />
                <NumberInput
                  label="Chunk overlap"
                  containerClassName="w-full"
                  control={control}
                  name="chunking.chunkOverlap"
                  min={0}
                  step={10}
                />
              </div>

              {value.chunking.mode === 'recursive' && <RecursiveSeparatorsField />}

              <ChunkPreProcessing control={control} />
            </div>
          )}

          {value.chunking.mode === 'parent_child' && (
            <div className="flex flex-col gap-6">
              <RecursiveSeparatorsField />
              <div className="flex flex-col gap-3">
                <Typography variant="caption" className="text-muted-foreground font-medium">
                  Parent splitter
                </Typography>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <NumberInput
                    label="Parent chunk size"
                    control={control}
                    name="chunking.parentChunkSize"
                    min={256}
                    step={128}
                  />
                  <NumberInput
                    label="Parent overlap"
                    control={control}
                    name="chunking.parentChunkOverlap"
                    min={0}
                    step={10}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <Typography variant="caption" className="text-muted-foreground font-medium">
                  Child splitter
                </Typography>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <NumberInput
                    label="Child chunk size"
                    control={control}
                    name="chunking.childChunkSize"
                    min={64}
                    step={64}
                  />
                  <NumberInput
                    label="Child overlap"
                    control={control}
                    name="chunking.childChunkOverlap"
                    min={0}
                    step={10}
                  />
                </div>
              </div>
              <Typography variant="caption">
                Recursive splits at parent size, then each parent is split into smaller child chunks
                for embeddings; retrieval resolves to parent context. Child size must not exceed
                parent size.
              </Typography>
              <ChunkPreProcessing control={control} />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-px">
            <Button
              startIcon={<EyeIcon className="size-4" />}
              onClick={onPreview}
              disabled={isPreviewLoading}
            >
              {isPreviewLoading ? 'Loading…' : 'Preview Chunk'}
            </Button>
            <Button
              variant="secondary"
              startIcon={<RefreshCcwIcon className="size-4" />}
              onClick={() => {
                reset({ ...value, chunking: DEFAULT_CHUNKING })
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
