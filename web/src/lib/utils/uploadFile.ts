import { fetchHelper } from '#/lib/fetch-helper'
import type { UploadedFileDto } from '#/lib/types/knowledge.type'

type UploadFileResponse = {
  uuid: string
  file_name: string
  mime_type: string
  size_bytes: number
}

const uploadFile = async (file: File): Promise<UploadedFileDto> => {
  const formData = new FormData()

  formData.append('file', file)

  const response = await fetchHelper<UploadFileResponse>('/api/uploads/files', {
    method: 'POST',
    body: formData,
  })

  return {
    uuid: response.uuid,
    fileName: response.file_name,
    mimeType: response.mime_type,
    sizeBytes: response.size_bytes,
  }
}

export default uploadFile
