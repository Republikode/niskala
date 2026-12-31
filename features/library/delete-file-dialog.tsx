'use client'

import { useState, useTransition } from 'react'
import { Trash2 } from 'lucide-react'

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
import type { FileItem } from '@/types'

import { deleteFileAction } from './actions'

type DeleteFileDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: FileItem | null
  onDeleted: (file: FileItem) => void
}

export function DeleteFileDialog({ open, onOpenChange, file, onDeleted }: DeleteFileDialogProps) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && pending) return
    if (!nextOpen) setError(null)
    onOpenChange(nextOpen)
  }

  function handleDelete() {
    if (!file || pending) return
    setError(null)

    startTransition(async () => {
      const result = await deleteFileAction(file.id)
      if (!result.ok) {
        setError(result.message ?? 'Berkas belum bisa dihapus. Coba lagi beberapa saat lagi.')
        return
      }
      onDeleted(file)
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:w-[min(30rem,calc(100vw-3rem))]">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-danger-soft text-danger">
              <Trash2 aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle>Hapus berkas ini?</DialogTitle>
              <DialogDescription>
                Berkas akan dihapus dari Pustaka dan tidak bisa dikembalikan. Anggota tim tidak
                akan bisa mengunduh atau membukanya lagi.
              </DialogDescription>
            </div>
          </div>
          <DialogCloseButton disabled={pending} />
        </DialogHeader>

        <DialogBody className="flex flex-col gap-4">
          {file ? (
            <p className="rounded-control border border-border bg-muted px-3.5 py-3 text-sm leading-5 font-medium break-words text-foreground">
              {file.name}
            </p>
          ) : null}
          <FormAlert message={error} />
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={pending}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleDelete} loading={pending}>
            {pending ? 'Menghapus…' : 'Hapus berkas'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
