import { useQueryClient } from '@tanstack/react-query'

import { FileDropzone } from '#/components/ui/form/file-dropzone'
import { Typography } from '#/components/ui/typography'
import TAGS from '#/constant'
import useAddDocument from '#/services/knowledge/useAddDocument'
import useUploadFile from '#/services/uploads/useUploadFile'

type Props = {
  collectionUuid: string
}

export default function DocumentUpload({ collectionUuid }: Props) {
  const qc = useQueryClient()

  const uploadFile = useUploadFile()
  const addDocument = useAddDocument({
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.DOCUMENTS] })
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, TAGS.COLLECTIONS] })
      await qc.invalidateQueries({ queryKey: [TAGS.KNOWLEDGE, collectionUuid, TAGS.CHUNKS] })
    },
  })

  return (
    <div className="flex flex-col gap-2">
      <Typography variant="body1" className="font-semibold">
        Upload documents
      </Typography>
      <FileDropzone
        accept=".pdf,.txt,.md,.docx"
        multiple
        disabled={uploadFile.isPending || addDocument.isPending}
        description="Upload files to index into this collection."
        onChange={(files) => {
          for (const f of files) {
            void uploadFile
              .mutateAsync(f)
              .then((uploaded) =>
                addDocument.mutateAsync({
                  collectionUuid,
                  fileName: uploaded.fileName,
                  mimeType: uploaded.mimeType,
                  sizeBytes: uploaded.sizeBytes,
                  tempFileUuid: uploaded.uuid,
                }),
              )
              .catch(() => {
                // Handled by mutation onError toast
              })
          }
        }}
      />
    </div>
  )
}
