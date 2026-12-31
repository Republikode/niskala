import type { FileDownload } from '@/services/library'

// Saves the sample payload the service returned as a browser download.
export function saveDownload(download: FileDownload): void {
  const blob = new Blob([download.content], { type: download.mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = download.fileName
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
