import type { FileItem, FileKind, ListParams, Paginated } from '@/types'

export type ListFilesParams = ListParams & {
  kind?: FileKind
  projectId?: string
}

export type UploadFileInput = {
  name: string
  mimeType: string
  size: number
  projectId?: string | null
}

// Mock download payload: the adapter returns sample text instead of stored bytes.
export type FileDownload = {
  fileName: string
  mimeType: string
  content: string
}

// Endpoints:
// GET|POST /files
// GET /files/{id}
// GET /files/{id}/download
// DELETE /files/{id}
export interface LibraryService {
  listFiles(params?: ListFilesParams): Promise<Paginated<FileItem>>
  getFile(id: string): Promise<FileItem>
  uploadFile(input: UploadFileInput): Promise<FileItem>
  downloadFile(id: string): Promise<FileDownload>
  deleteFile(id: string): Promise<void>
}
