'use client'

import Link from 'next/link'
import { Download, Trash2 } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { FILE_KIND_LABEL, formatFileSize } from '@/lib/constants/library'
import { formatShortDate } from '@/lib/format/date'
import type { FileItem } from '@/types'

import { FileIcon } from './file-icon'

type LibraryListProps = {
  files: FileItem[]
  projectNames: Map<string, string>
  downloadingId: string | null
  onOpen: (file: FileItem) => void
  onDownload: (file: FileItem) => void
  onDelete: (file: FileItem) => void
}

const GRID_COLUMNS =
  'xl:grid-cols-[minmax(0,1fr)_10rem_8.5rem_9.5rem_5.5rem] xl:gap-x-4'

export function LibraryList({
  files,
  projectNames,
  downloadingId,
  onOpen,
  onDownload,
  onDelete,
}: LibraryListProps) {
  return (
    <Card className="overflow-hidden">
      <div
        aria-hidden
        className={`hidden border-b border-border bg-background/60 px-5 py-2.5 text-xs leading-4 font-medium text-muted-foreground xl:grid ${GRID_COLUMNS}`}
      >
        <span>Berkas</span>
        <span>Pemilik</span>
        <span>Diunggah</span>
        <span>Proyek</span>
        <span className="text-right">Aksi</span>
      </div>

      <ul className="flex flex-col divide-y divide-border">
        {files.map((file) => {
          const projectName = file.projectId ? (projectNames.get(file.projectId) ?? null) : null
          const downloading = downloadingId === file.id

          return (
            <li
              key={file.id}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-4 xl:items-center xl:px-5 ${GRID_COLUMNS}`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <FileIcon kind={file.kind} className="mt-0.5 xl:mt-0" />
                <div className="flex min-w-0 flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => onOpen(file)}
                    className="w-fit max-w-full rounded-control py-0.5 text-left text-sm leading-5 font-medium break-words text-pretty text-foreground underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {file.name}
                  </button>
                  <p className="text-xs leading-4 text-muted-foreground">
                    {FILE_KIND_LABEL[file.kind]} · {formatFileSize(file.size)}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-muted-foreground xl:hidden">
                    <span className="inline-flex items-center gap-1.5">
                      <Avatar name={file.owner.name} size="sm" className="size-5 text-[10px]" />
                      <span className="sr-only">Pemilik: </span>
                      {file.owner.name}
                    </span>
                    <span aria-hidden>·</span>
                    <span>
                      <span className="sr-only">Diunggah </span>
                      <time dateTime={file.uploadedAt}>{formatShortDate(file.uploadedAt)}</time>
                    </span>
                    <span aria-hidden>·</span>
                    <span className="min-w-0 truncate">
                      <span className="sr-only">Proyek: </span>
                      {projectName ?? 'Tanpa proyek'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden min-w-0 items-center gap-2 xl:flex">
                <Avatar name={file.owner.name} size="sm" />
                <span className="truncate text-sm leading-5 text-foreground">
                  <span className="sr-only">Pemilik: </span>
                  {file.owner.name}
                </span>
              </div>

              <div className="hidden xl:block">
                <time
                  dateTime={file.uploadedAt}
                  className="text-sm leading-5 text-muted-foreground"
                >
                  <span className="sr-only">Diunggah </span>
                  {formatShortDate(file.uploadedAt)}
                </time>
              </div>

              <div className="hidden min-w-0 xl:block">
                {projectName && file.projectId ? (
                  <Link
                    href={`/projects/${file.projectId}`}
                    className="-mx-1 block max-w-full truncate rounded-control px-1 py-0.5 text-sm leading-5 text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="sr-only">Proyek: </span>
                    {projectName}
                  </Link>
                ) : (
                  <span className="text-sm leading-5 text-muted-foreground">
                    <span className="sr-only">Proyek: </span>
                    Tanpa proyek
                  </span>
                )}
              </div>

              <div className="col-start-2 row-start-1 flex shrink-0 items-center justify-self-end xl:col-start-auto xl:row-start-auto">
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  disabled={downloading}
                  aria-label={`Unduh berkas contoh ${file.name}`}
                  className="grid size-9 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  {downloading ? (
                    <Spinner className="size-4" label="Menyiapkan unduhan" />
                  ) : (
                    <Download aria-hidden className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(file)}
                  aria-label={`Hapus berkas ${file.name}`}
                  className="grid size-9 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
