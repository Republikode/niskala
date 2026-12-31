'use client'

import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { CircleAlert, UploadCloud } from 'lucide-react'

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
import { FormAlert } from '@/components/ui/form-alert'
import { SelectField } from '@/components/ui/form-field'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import {
  ALLOWED_UPLOAD_ACCEPT,
  formatFileSize,
  inferMimeType,
  MAX_UPLOAD_BYTES,
  validateUploadCandidate,
} from '@/lib/constants/library'
import { cn } from '@/lib/utils'
import type { FileItem, Project } from '@/types'

import { uploadFileAction, type UploadFileActionState } from './actions'

type FileUploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Project[]
  onUploaded: (file: FileItem) => void
}

const UPLOAD_SIMULATION_MS = 700
const UPLOAD_FORM_FALLBACK = 'Berkas belum bisa diunggah. Coba lagi beberapa saat lagi.'

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export function FileUploadDialog({
  open,
  onOpenChange,
  projects,
  onUploaded,
}: FileUploadDialogProps) {
  const [busy, setBusy] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && busy) return
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <div className="flex flex-col gap-1">
            <DialogTitle>Unggah berkas</DialogTitle>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Berkas akan muncul di Pustaka dan bisa diakses anggota tim.
            </p>
          </div>
          <DialogCloseButton disabled={busy} />
        </DialogHeader>

        <UploadForm
          projects={projects}
          onBusyChange={setBusy}
          onCancel={() => onOpenChange(false)}
          onUploaded={onUploaded}
        />
      </DialogContent>
    </Dialog>
  )
}

function UploadForm({
  projects,
  onBusyChange,
  onCancel,
  onUploaded,
}: {
  projects: Project[]
  onBusyChange: (busy: boolean) => void
  onCancel: () => void
  onUploaded: (file: FileItem) => void
}) {
  const formId = useId()
  const inputId = `${formId}-file`
  const projectFieldId = `${formId}-project`

  const [file, setFile] = useState<File | null>(null)
  const [project, setProject] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [projectError, setProjectError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
    },
    [],
  )

  function stopProgressTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  function selectFile(next: File | null) {
    setFormError(null)
    if (!next) {
      setFile(null)
      setFileError('Pilih berkas yang ingin diunggah.')
      return
    }

    const candidateError = validateUploadCandidate({
      name: next.name,
      mimeType: next.type,
      size: next.size,
    })
    if (candidateError) {
      setFile(null)
      setFileError(candidateError)
      return
    }

    setFile(next)
    setFileError(null)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragActive(false)
    if (pending) return
    selectFile(event.dataTransfer.files?.[0] ?? null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setFormError(null)

    if (!file) {
      setFileError('Pilih berkas yang ingin diunggah.')
      return
    }

    const candidateError = validateUploadCandidate({
      name: file.name,
      mimeType: file.type,
      size: file.size,
    })
    if (candidateError) {
      setFileError(candidateError)
      return
    }

    if (project && !projects.some((item) => item.id === project)) {
      setProjectError('Proyek tidak ditemukan.')
      return
    }

    setPending(true)
    onBusyChange(true)
    setProgress(6)

    timerRef.current = window.setInterval(() => {
      setProgress((current) =>
        current >= 90 ? 90 : Math.min(90, current + 5 + Math.round(Math.random() * 7)),
      )
    }, 90)

    let result: UploadFileActionState
    try {
      // Run the fake progress for at least UPLOAD_SIMULATION_MS so the upload
      // state is visible even when the mock adapter answers quickly.
      const [actionResult] = await Promise.all([
        uploadFileAction({
          name: file.name,
          mimeType: file.type || inferMimeType(file.name),
          size: file.size,
          projectId: project || null,
        }),
        wait(UPLOAD_SIMULATION_MS),
      ])
      result = actionResult
    } catch {
      result = { ok: false, message: UPLOAD_FORM_FALLBACK }
    }

    stopProgressTimer()

    if (!result.ok) {
      setPending(false)
      onBusyChange(false)
      setProgress(0)
      if (result.fieldErrors?.file) setFileError(result.fieldErrors.file)
      if (result.fieldErrors?.projectId) setProjectError(result.fieldErrors.projectId)
      setFormError(result.message ?? UPLOAD_FORM_FALLBACK)
      return
    }

    setProgress(100)
    await wait(250)
    onBusyChange(false)
    onUploaded(result.file)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody className="flex flex-col gap-5">
        <FormAlert message={formError} />

        <div className="flex flex-col gap-2">
          <label
            htmlFor={inputId}
            onDragOver={(event) => {
              event.preventDefault()
              if (!pending) setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-3 rounded-card border border-dashed px-4 py-6 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
              dragActive
                ? 'border-primary bg-primary-soft'
                : 'border-border bg-background hover:bg-muted/60',
              pending && 'pointer-events-none opacity-60',
            )}
          >
            <input
              id={inputId}
              type="file"
              accept={ALLOWED_UPLOAD_ACCEPT}
              disabled={pending}
              aria-invalid={fileError ? true : undefined}
              aria-describedby={fileError ? `${inputId}-error` : `${inputId}-hint`}
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null
                // Reset so picking the same file again still fires onChange.
                event.target.value = ''
                selectFile(next)
              }}
              className="sr-only"
            />
            <span
              className={cn(
                'grid size-11 place-items-center rounded-control border border-border bg-surface',
                dragActive ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <UploadCloud aria-hidden className="size-5" />
            </span>
            {file ? (
              <span className="flex min-w-0 flex-col gap-1">
                <span className="max-w-full text-sm leading-5 font-medium break-words text-foreground">
                  {file.name}
                </span>
                <span className="text-xs leading-4 text-muted-foreground">
                  {formatFileSize(file.size)} · Klik untuk mengganti berkas
                </span>
              </span>
            ) : (
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-sm leading-5 font-medium text-foreground">
                  Seret berkas ke sini atau klik untuk memilih
                </span>
                <span className="text-xs leading-4 text-muted-foreground">
                  Satu berkas per unggahan.
                </span>
              </span>
            )}
          </label>

          {fileError ? (
            <p
              id={`${inputId}-error`}
              role="alert"
              className="flex items-start gap-1.5 text-sm leading-relaxed text-danger"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{fileError}</span>
            </p>
          ) : (
            <p id={`${inputId}-hint`} className="text-xs leading-4 text-muted-foreground">
              PDF, dokumen, spreadsheet, presentasi, gambar, teks, atau ZIP. Maksimal{' '}
              {formatFileSize(MAX_UPLOAD_BYTES)}.
            </p>
          )}
        </div>

        <SelectField
          id={projectFieldId}
          name="projectId"
          label="Proyek (opsional)"
          value={project}
          onChange={(event) => {
            setProject(event.target.value)
            if (projectError) setProjectError(null)
          }}
          error={projectError ?? undefined}
          hint="Kaitkan berkas dengan proyek agar mudah ditemukan tim."
          disabled={pending}
        >
          <option value="">Tanpa proyek</option>
          {projects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>

        {pending ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-2 rounded-control border border-border bg-background px-3.5 py-3"
          >
            <div className="flex items-center justify-between gap-3 text-sm leading-5">
              <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                <Spinner className="size-4" />
                <span className="truncate">Mengunggah {file?.name}…</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} label="Progres unggah berkas" />
            <p className="text-xs leading-4 text-muted-foreground text-pretty">
              Simulasi unggah: hanya informasi berkas yang dikirim, isi berkas tidak disimpan.
            </p>
          </div>
        ) : null}
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          {pending ? 'Mengunggah…' : 'Unggah berkas'}
        </Button>
      </DialogFooter>
    </form>
  )
}
