'use client'

import Link from 'next/link'
import { Download, Trash2 } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FILE_KIND_LABEL, formatFileSize } from '@/lib/constants/library'
import { formatClockTime, formatRelativeTime, formatShortDate } from '@/lib/format/date'
import type { FileItem } from '@/types'

import { FileIcon } from './file-icon'

type FileDetailPanelProps = {
  file: FileItem | null
  projectName: string | null
  now: Date
  downloading: boolean
  onClose: () => void
  onDownload: (file: FileItem) => void
  onDelete: (file: FileItem) => void
}

export function FileDetailPanel({
  file,
  projectName,
  now,
  downloading,
  onClose,
  onDownload,
  onDelete,
}: FileDetailPanelProps) {
  if (!file) return null

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent variant="panel">
        <DialogHeader>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <FileIcon kind={file.kind} className="mt-0.5" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="text-xs leading-4 font-medium text-muted-foreground">Detail berkas</p>
              <DialogTitle className="text-xl leading-7 break-words">{file.name}</DialogTitle>
            </div>
          </div>
          <DialogCloseButton />
        </DialogHeader>

        <DialogBody className="flex flex-col gap-6">
          <section className="flex flex-col gap-2.5">
            <h3 className="text-sm leading-5 font-semibold text-foreground">Pratinjau</h3>
            <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-background px-4 py-7 text-center">
              <FileIcon kind={file.kind} size="lg" />
              <div className="flex flex-col gap-1">
                <p className="text-sm leading-5 font-medium break-words text-foreground">
                  {file.name}
                </p>
                <p className="text-xs leading-4 text-muted-foreground">
                  {FILE_KIND_LABEL[file.kind]} · {formatFileSize(file.size)}
                </p>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground text-pretty">
                Pratinjau isi berkas belum tersedia di prototipe ini. Unduh berkas contoh untuk
                melihat isi contohnya.
              </p>
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <h3 className="text-sm leading-5 font-semibold text-foreground">Informasi</h3>
            <dl className="flex flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-background">
              <DetailRow label="Jenis">
                <Badge variant="neutral">{FILE_KIND_LABEL[file.kind]}</Badge>
                <span className="max-w-full truncate text-xs leading-4 text-muted-foreground">
                  {file.mimeType}
                </span>
              </DetailRow>

              <DetailRow label="Ukuran">
                <span className="text-sm leading-5 text-foreground">
                  {formatFileSize(file.size)}
                </span>
              </DetailRow>

              <DetailRow label="Pemilik">
                <span className="flex items-center gap-2.5">
                  <Avatar name={file.owner.name} size="sm" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm leading-5 font-medium text-foreground">
                      {file.owner.name}
                    </span>
                    <span className="truncate text-xs leading-4 text-muted-foreground">
                      {file.owner.jobTitle ?? 'Anggota tim'}
                    </span>
                  </span>
                </span>
              </DetailRow>

              <DetailRow label="Diunggah">
                <span className="text-sm leading-5 text-foreground">
                  {formatShortDate(file.uploadedAt)}, {formatClockTime(file.uploadedAt)} WITA
                </span>
                <span className="text-xs leading-4 text-muted-foreground">
                  {formatRelativeTime(file.uploadedAt, now)}
                </span>
              </DetailRow>

              <DetailRow label="Proyek">
                {projectName && file.projectId ? (
                  <Link
                    href={`/projects/${file.projectId}`}
                    className="max-w-full truncate rounded-control py-0.5 text-sm leading-5 font-medium text-primary-hover underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {projectName}
                  </Link>
                ) : (
                  <span className="text-sm leading-5 text-muted-foreground">Tanpa proyek</span>
                )}
              </DetailRow>
            </dl>
          </section>
        </DialogBody>

        <DialogFooter>
          <Button
            variant="outline"
            className="border-danger/30 text-danger hover:bg-danger-soft sm:mr-auto"
            onClick={() => onDelete(file)}
          >
            <Trash2 aria-hidden className="size-4" />
            Hapus
          </Button>
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
          <Button onClick={() => onDownload(file)} loading={downloading}>
            {downloading ? 'Menyiapkan…' : 'Unduh contoh'}
            {downloading ? null : <Download aria-hidden className="size-4" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 pt-0.5 text-sm leading-5 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-col items-end gap-1 text-right">{children}</dd>
    </div>
  )
}
