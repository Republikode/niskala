'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { validateUploadCandidate } from '@/lib/constants/library'
import { libraryService, type FileDownload } from '@/services/library'
import type { FileItem } from '@/types'

import { normalizeUploadForm, toUploadInput, type UploadField } from './validation'

export type UploadFileActionState = { ok: true; file: FileItem } | ActionFailure<UploadField>

export type DownloadFileActionState = { ok: true; download: FileDownload } | ActionFailure

export type DeleteFileActionState = { ok: true } | ActionFailure

function revalidateLibraryViews() {
  revalidatePath('/library')
  revalidatePath('/dashboard')
}

function readFileId(id: unknown): string | null {
  return typeof id === 'string' && id.trim() ? id.trim() : null
}

export async function uploadFileAction(input: unknown): Promise<UploadFileActionState> {
  const values = normalizeUploadForm(input)
  const candidateError = validateUploadCandidate({
    name: values.name,
    mimeType: values.mimeType,
    size: values.size,
  })
  if (candidateError) {
    return {
      ok: false,
      message: 'Periksa kembali berkas yang dipilih.',
      fieldErrors: { file: candidateError },
    }
  }
  // Client-side project ids cannot be trusted; the service validates them
  // against the real project list (422 fieldErrors flow back to the form).

  try {
    const file = await libraryService.uploadFile(toUploadInput(values))
    revalidateLibraryViews()
    return { ok: true, file }
  } catch (error) {
    return toActionFailure(error, 'Berkas belum bisa diunggah. Coba lagi beberapa saat lagi.')
  }
}

export async function downloadFileAction(id: unknown): Promise<DownloadFileActionState> {
  const fileId = readFileId(id)
  if (!fileId) return { ok: false, message: 'Berkas tidak ditemukan.' }

  try {
    const download = await libraryService.downloadFile(fileId)
    return { ok: true, download }
  } catch (error) {
    return toActionFailure(error, 'Berkas contoh belum bisa diunduh. Coba lagi beberapa saat lagi.')
  }
}

export async function deleteFileAction(id: unknown): Promise<DeleteFileActionState> {
  const fileId = readFileId(id)
  if (!fileId) return { ok: false, message: 'Berkas tidak ditemukan.' }

  try {
    await libraryService.deleteFile(fileId)
    revalidateLibraryViews()
    return { ok: true }
  } catch (error) {
    return toActionFailure(error, 'Berkas belum bisa dihapus. Coba lagi beberapa saat lagi.')
  }
}
