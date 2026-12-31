'use client'

import { useId, useState, useTransition, type FormEvent } from 'react'
import { CircleAlert } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { SelectField, TextField, TextareaField } from '@/components/ui/form-field'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL } from '@/lib/constants/projects'
import { cn } from '@/lib/utils'
import type { Project, ProjectStatus, UserSummary } from '@/types'

import { createProjectAction, updateProjectAction } from './actions'
import {
  PROJECT_DESCRIPTION_MAX,
  PROJECT_NAME_MAX,
  validateProjectForm,
  type ProjectField,
  type ProjectFieldErrors,
  type ProjectFormValues,
} from './validation'

type ProjectFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: Project | null
  users: UserSummary[]
  currentUserId: string
  onSaved: (project: Project, mode: 'create' | 'edit') => void
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project = null,
  users,
  currentUserId,
  onSaved,
}: ProjectFormDialogProps) {
  const [busy, setBusy] = useState(false)
  const isEdit = Boolean(project)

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
            <DialogTitle>{isEdit ? 'Ubah proyek' : 'Proyek baru'}</DialogTitle>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              {isEdit
                ? 'Perbarui informasi, status, dan anggota proyek.'
                : 'Isi informasi dasar proyek lalu pilih anggota tim yang terlibat.'}
            </p>
          </div>
          <DialogCloseButton disabled={busy} />
        </DialogHeader>

        <ProjectFormBody
          project={project}
          users={users}
          currentUserId={currentUserId}
          onBusyChange={setBusy}
          onCancel={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  )
}

function ProjectFormBody({
  project,
  users,
  currentUserId,
  onBusyChange,
  onCancel,
  onSaved,
}: {
  project: Project | null
  users: UserSummary[]
  currentUserId: string
  onBusyChange: (busy: boolean) => void
  onCancel: () => void
  onSaved: (project: Project, mode: 'create' | 'edit') => void
}) {
  const formId = useId()
  const ids: Record<ProjectField, string> = {
    name: `${formId}-name`,
    description: `${formId}-description`,
    status: `${formId}-status`,
    progress: `${formId}-progress`,
    ownerId: `${formId}-owner`,
    memberIds: `${formId}-members`,
  }
  const errorIds: Record<ProjectField, string> = {
    name: `${ids.name}-error`,
    description: `${ids.description}-error`,
    status: `${ids.status}-error`,
    progress: `${ids.progress}-error`,
    ownerId: `${ids.ownerId}-error`,
    memberIds: `${ids.memberIds}-error`,
  }

  const [values, setValues] = useState<ProjectFormValues>(() => {
    if (project) {
      return {
        name: project.name,
        description: project.description ?? '',
        status: project.status,
        progress: String(project.progress),
        ownerId: project.owner?.id ?? '',
        memberIds: project.members.map((member) => member.id),
      }
    }
    const defaultOwner = users.some((user) => user.id === currentUserId)
      ? currentUserId
      : (users[0]?.id ?? '')
    return {
      name: '',
      description: '',
      status: 'active',
      progress: '0',
      ownerId: defaultOwner,
      memberIds: defaultOwner ? [defaultOwner] : [],
    }
  })
  const [fieldErrors, setFieldErrors] = useState<ProjectFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function clearFieldError(field: ProjectField) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  function setField<K extends keyof ProjectFormValues>(field: K, value: ProjectFormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }))
    clearFieldError(field)
  }

  function handleStatusChange(status: ProjectStatus) {
    setValues((prev) => ({
      ...prev,
      status,
      // Completed projects are 100% done; keep the number field in step.
      progress: status === 'completed' ? '100' : prev.progress,
    }))
    clearFieldError('status')
  }

  function handleOwnerChange(ownerId: string) {
    setValues((prev) => ({
      ...prev,
      ownerId,
      memberIds:
        ownerId && !prev.memberIds.includes(ownerId) ? [...prev.memberIds, ownerId] : prev.memberIds,
    }))
    clearFieldError('ownerId')
    clearFieldError('memberIds')
  }

  function toggleMember(userId: string, checked: boolean) {
    setValues((prev) => ({
      ...prev,
      memberIds: checked
        ? Array.from(new Set([...prev.memberIds, userId]))
        : prev.memberIds.filter((id) => id !== userId),
    }))
    clearFieldError('memberIds')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validateProjectForm(values)
    setFieldErrors(errors)
    setFormError(null)

    const firstInvalid = FIELD_FOCUS_ORDER.find((field) => errors[field])
    if (firstInvalid) {
      document.getElementById(ids[firstInvalid])?.focus()
      return
    }

    startTransition(async () => {
      onBusyChange(true)
      try {
        const result = project
          ? await updateProjectAction(project.id, values)
          : await createProjectAction(values)

        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {})
          setFormError(result.message ?? 'Proyek belum bisa disimpan. Coba lagi beberapa saat lagi.')
          return
        }
        onSaved(result.project, project ? 'edit' : 'create')
      } finally {
        onBusyChange(false)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody className="flex flex-col gap-5">
        <FormAlert message={formError} />
        {users.length === 0 ? (
          <Alert variant="warning" title="Daftar anggota belum tersedia">
            Proyek membutuhkan pemilik dan anggota. Muat ulang halaman untuk mencoba lagi.
          </Alert>
        ) : null}

        <TextField
          id={ids.name}
          name="name"
          label="Nama proyek"
          placeholder="Contoh: Redesign situs perusahaan"
          value={values.name}
          onChange={(event) => setField('name', event.target.value)}
          error={fieldErrors.name}
          hint={`${PROJECT_NAME_MAX - values.name.trim().length} karakter tersisa`}
          maxLength={PROJECT_NAME_MAX + 40}
          disabled={pending}
          required
          autoFocus
        />

        <TextareaField
          id={ids.description}
          name="description"
          label="Deskripsi"
          placeholder="Tujuan dan ruang lingkup proyek (opsional)"
          rows={3}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
          error={fieldErrors.description}
          hint={`Opsional, maksimal ${PROJECT_DESCRIPTION_MAX} karakter.`}
          disabled={pending}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id={ids.status}
            name="status"
            label="Status"
            value={values.status}
            onChange={(event) => handleStatusChange(event.target.value as ProjectStatus)}
            error={fieldErrors.status}
            disabled={pending}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {PROJECT_STATUS_LABEL[status]}
              </option>
            ))}
          </SelectField>

          <TextField
            id={ids.progress}
            name="progress"
            label="Progres (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            step={1}
            value={values.progress}
            onChange={(event) => setField('progress', event.target.value)}
            error={fieldErrors.progress}
            disabled={pending}
            required
          />
        </div>

        <SelectField
          id={ids.ownerId}
          name="ownerId"
          label="Pemilik proyek"
          value={values.ownerId}
          onChange={(event) => handleOwnerChange(event.target.value)}
          error={fieldErrors.ownerId}
          disabled={pending || users.length === 0}
        >
          {users.length === 0 ? <option value="">Belum ada anggota</option> : null}
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
              {user.jobTitle ? ` — ${user.jobTitle}` : ''}
            </option>
          ))}
        </SelectField>

        <fieldset
          className="flex flex-col gap-2"
          aria-describedby={fieldErrors.memberIds ? errorIds.memberIds : undefined}
        >
          <legend className="text-sm leading-5 font-medium text-foreground select-none">
            Anggota
          </legend>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Anggota bisa melihat dan mengerjakan tugas proyek ini.
          </p>
          <ul
            id={ids.memberIds}
            tabIndex={-1}
            className="grid gap-2 outline-none sm:grid-cols-2"
          >
            {users.map((user) => {
              const isOwner = user.id === values.ownerId
              const checked = isOwner || values.memberIds.includes(user.id)
              return (
                <li key={user.id}>
                  <label
                    className={cn(
                      'flex items-center gap-2.5 rounded-control border px-3 py-2 transition-colors',
                      checked
                        ? 'border-primary/40 bg-primary-soft'
                        : 'border-border bg-surface hover:bg-muted',
                      isOwner ? 'cursor-default' : 'cursor-pointer',
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      disabled={isOwner || pending}
                      onChange={(event) => toggleMember(user.id, event.target.checked)}
                    />
                    <Avatar name={user.name} size="sm" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm leading-5 font-medium text-foreground">
                        {user.name}
                        {isOwner ? (
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            Pemilik
                          </span>
                        ) : null}
                      </span>
                      <span className="truncate text-xs leading-4 text-muted-foreground">
                        {user.jobTitle ?? 'Anggota tim'}
                      </span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          {fieldErrors.memberIds ? (
            <p id={errorIds.memberIds} className="flex items-start gap-1.5 text-sm text-danger">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{fieldErrors.memberIds}</span>
            </p>
          ) : null}
        </fieldset>
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          {pending ? 'Menyimpan…' : project ? 'Simpan perubahan' : 'Buat proyek'}
        </Button>
      </DialogFooter>
    </form>
  )
}

const FIELD_FOCUS_ORDER: ProjectField[] = [
  'name',
  'description',
  'progress',
  'ownerId',
  'memberIds',
  'status',
]
