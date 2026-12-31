'use client'

import { useState, useTransition } from 'react'
import { Archive } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormAlert } from '@/components/ui/form-alert'
import type { Project } from '@/types'

import { archiveProjectAction } from './actions'

type ArchiveProjectDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onArchived: (project: Project) => void
}

export function ArchiveProjectDialog({
  open,
  onOpenChange,
  project,
  onArchived,
}: ArchiveProjectDialogProps) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && pending) return
    if (!nextOpen) setError(null)
    onOpenChange(nextOpen)
  }

  function handleArchive() {
    if (!project || pending) return
    setError(null)

    startTransition(async () => {
      const result = await archiveProjectAction(project.id)
      if (!result.ok) {
        setError(result.message ?? 'Proyek belum bisa diarsipkan. Coba lagi beberapa saat lagi.')
        return
      }
      onArchived(project)
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:w-[min(30rem,calc(100vw-3rem))]">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-warning-soft text-warning">
              <Archive aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle>Arsipkan proyek?</DialogTitle>
              <DialogDescription>
                Proyek tetap bisa dilihat beserta tugasnya, tetapi tidak lagi dihitung sebagai
                proyek aktif. Statusnya bisa diubah kembali lewat menu Ubah proyek.
              </DialogDescription>
            </div>
          </div>
          <DialogCloseButton disabled={pending} />
        </DialogHeader>

        <DialogBody className="flex flex-col gap-4">
          {project ? (
            <p className="rounded-control border border-border bg-muted px-3.5 py-3 text-sm leading-5 font-medium text-foreground">
              {project.name}
            </p>
          ) : null}
          <FormAlert message={error} />
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={pending}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleArchive} loading={pending}>
            {pending ? 'Mengarsipkan…' : 'Arsipkan proyek'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
