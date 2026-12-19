import type { Control } from 'react-hook-form'

import { Checkbox } from '#/components/ui/form/checkbox'
import { Label } from '#/components/ui/form/label'
import { Typography } from '#/components/ui/typography'

import type { KnowledgeFormType } from '../../-utils/knowledge.schema'

export default function ChunkPreProcessing({ control }: { control: Control<KnowledgeFormType> }) {
  return (
    <div className="flex flex-col gap-3">
      <Typography variant="body1" weight="medium">
        Text pre-processing
      </Typography>

      <Label className="flex items-start gap-2 hover:cursor-pointer">
        <Checkbox control={control} name="chunking.replaceConsecutiveSpaces" />
        <div className="-mt-0.5">
          <Typography variant="body1" className="text-sm">
            Replace consecutive spaces, newlines and tabs
          </Typography>
          <Typography variant="caption">
            Normalize whitespace to improve chunk consistency.
          </Typography>
        </div>
      </Label>

      <Label className="flex items-start gap-2 hover:cursor-pointer">
        <Checkbox control={control} name="chunking.removeUrlsAndEmails" />
        <div className="-mt-0.5">
          <Typography variant="body1" className="text-sm">
            Remove URLs and email addresses
          </Typography>
          <Typography variant="caption">
            Avoids indexing sensitive links or contact data.
          </Typography>
        </div>
      </Label>

      <Label className="flex items-start gap-2 hover:cursor-pointer">
        <Checkbox control={control} name="chunking.preserveStructure" />
        <div className="-mt-0.5">
          <Typography variant="body1" className="text-sm">
            Preserve Markdown structure
          </Typography>
          <Typography variant="caption">
            Keeps headings and table markup intact so the LLM sees formatted context.
          </Typography>
        </div>
      </Label>
    </div>
  )
}
