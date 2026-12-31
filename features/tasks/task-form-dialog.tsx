'use client'

import { useId, useState, useTransition, type FormEvent } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormAlert } from '@/components/ui/form-alert'
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SelectField, TextField, TextareaField } from '@/components/ui/form-field'
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABEL,
  TASK_STATUSES,
  TASK_STATUS_LABEL,
} from '@/lib/constants/tasks'
import { toDateTimeInputValue } from '@/lib/format/date'
import type { Project, Task, TaskPriority, TaskStatus, UserSummary } from '@/types'

import { createTaskAction, updateTaskAction } from './actions'
import {
  TASK_DESCRIPTION_MAX,
  TASK_TITLE_MAX,
  validateTaskForm,
  type TaskField,
  type TaskFieldErrors,
  type TaskFormValues,
} from './validation'

type TaskFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: Task | null
  defaults?: { status?: TaskStatus; projectId?: string }
  projects: Project[]
  users: UserSummary[]
  currentUserId: string
  onSaved: (task: Task, mode: 'create' | 'edit') => void
}

export function TaskFormDialog({
  open,
  onOpenChange,
  task = null,
  defaults,
  projects,
  users,
  currentUserId,
  onSaved,
}: TaskFormDialogProps) {
  const [busy, setBusy] = useState(false)
  const isEdit = Boolean(task)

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
            <DialogTitle>{isEdit ? 'Ubah tugas' : 'Tugas baru'}</DialogTitle>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              {isEdit
                ? 'Perbarui detail, penanggung jawab, atau tenggat tugas.'
                : 'Catat tugas baru dan tentukan siapa yang mengerjakannya.'}
            </p>
          </div>
          <DialogCloseButton disabled={busy} />
        </DialogHeader>

        <TaskFormBody
          task={task}
          defaults={defaults}
          projects={projects}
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

function TaskFormBody({
  task,
  defaults,
  projects,
  users,
  currentUserId,
  onBusyChange,
  onCancel,
  onSaved,
}: {
  task: Task | null
  defaults?: { status?: TaskStatus; projectId?: string }
  projects: Project[]
  users: UserSummary[]
  currentUserId: string
  onBusyChange: (busy: boolean) => void
  onCancel: () => void
  onSaved: (task: Task, mode: 'create' | 'edit') => void
}) {
  const formId = useId()
  const ids: Record<TaskField, string> = {
    title: `${formId}-title`,
    description: `${formId}-description`,
    status: `${formId}-status`,
    priority: `${formId}-priority`,
    projectId: `${formId}-project`,
    assigneeId: `${formId}-assignee`,
    dueDate: `${formId}-due`,
  }

  const [values, setValues] = useState<TaskFormValues>(() => {
    if (task) {
      return {
        title: task.title,
        description: task.description ?? '',
        status: task.status,
        priority: task.priority,
        projectId: task.projectId ?? '',
        assigneeId: task.assignee?.id ?? '',
        dueDate: toDateTimeInputValue(task.dueDate),
      }
    }

    const fallbackProjectId =
      defaults?.projectId && projects.some((project) => project.id === defaults.projectId)
        ? defaults.projectId
        : (projects.find((project) => project.status === 'active')?.id ?? projects[0]?.id ?? '')
    const fallbackAssigneeId = users.some((user) => user.id === currentUserId) ? currentUserId : ''

    return {
      title: '',
      description: '',
      status: defaults?.status ?? 'todo',
      priority: 'medium',
      projectId: fallbackProjectId,
      assigneeId: fallbackAssigneeId,
      dueDate: '',
    }
  })
  const [fieldErrors, setFieldErrors] = useState<TaskFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function clearFieldError(field: TaskField) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  function setField<K extends keyof TaskFormValues>(field: K, value: TaskFormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }))
    clearFieldError(field)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validateTaskForm(values)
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
        const result = task
          ? await updateTaskAction(task.id, values)
          : await createTaskAction(values)

        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {})
          setFormError(result.message ?? 'Tugas belum bisa disimpan. Coba lagi beberapa saat lagi.')
          return
        }
        onSaved(result.task, task ? 'edit' : 'create')
      } finally {
        onBusyChange(false)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody className="flex flex-col gap-5">
        <FormAlert message={formError} />
        {projects.length === 0 ? (
          <Alert variant="warning" title="Belum ada proyek">
            Setiap tugas perlu proyek. Buat proyek terlebih dahulu di halaman Proyek.
          </Alert>
        ) : null}

        <TextField
          id={ids.title}
          name="title"
          label="Judul tugas"
          placeholder="Contoh: Perbaiki validasi formulir login"
          value={values.title}
          onChange={(event) => setField('title', event.target.value)}
          error={fieldErrors.title}
          hint={`Maksimal ${TASK_TITLE_MAX} karakter.`}
          maxLength={TASK_TITLE_MAX + 40}
          disabled={pending}
          required
          autoFocus
        />

        <TextareaField
          id={ids.description}
          name="description"
          label="Deskripsi"
          placeholder="Detail pekerjaan, kriteria selesai, atau tautan referensi (opsional)"
          rows={3}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
          error={fieldErrors.description}
          hint={`Opsional, maksimal ${TASK_DESCRIPTION_MAX} karakter.`}
          disabled={pending}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id={ids.status}
            name="status"
            label="Status"
            value={values.status}
            onChange={(event) => setField('status', event.target.value as TaskStatus)}
            error={fieldErrors.status}
            disabled={pending}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABEL[status]}
              </option>
            ))}
          </SelectField>

          <SelectField
            id={ids.priority}
            name="priority"
            label="Prioritas"
            value={values.priority}
            onChange={(event) => setField('priority', event.target.value as TaskPriority)}
            error={fieldErrors.priority}
            disabled={pending}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABEL[priority]}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id={ids.projectId}
            name="projectId"
            label="Proyek"
            value={values.projectId}
            onChange={(event) => setField('projectId', event.target.value)}
            error={fieldErrors.projectId}
            disabled={pending || projects.length === 0}
          >
            {projects.length === 0 ? <option value="">Belum ada proyek</option> : null}
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </SelectField>

          <SelectField
            id={ids.assigneeId}
            name="assigneeId"
            label="Penanggung jawab"
            value={values.assigneeId}
            onChange={(event) => setField('assigneeId', event.target.value)}
            error={fieldErrors.assigneeId}
            disabled={pending}
          >
            <option value="">Belum ditugaskan</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
                {user.jobTitle ? ` — ${user.jobTitle}` : ''}
              </option>
            ))}
          </SelectField>
        </div>

        <TextField
          id={ids.dueDate}
          name="dueDate"
          label="Tenggat"
          type="datetime-local"
          value={values.dueDate}
          onChange={(event) => setField('dueDate', event.target.value)}
          error={fieldErrors.dueDate}
          hint="Waktu Indonesia Tengah (WITA, UTC+8). Kosongkan jika belum ada tenggat."
          disabled={pending}
          labelAction={
            values.dueDate ? (
              <button
                type="button"
                onClick={() => setField('dueDate', '')}
                disabled={pending}
                className="rounded-control px-1.5 py-0.5 text-xs leading-5 font-medium text-primary-hover underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
              >
                Hapus tenggat
              </button>
            ) : null
          }
        />
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          {pending ? 'Menyimpan…' : task ? 'Simpan perubahan' : 'Buat tugas'}
        </Button>
      </DialogFooter>
    </form>
  )
}

const FIELD_FOCUS_ORDER: TaskField[] = [
  'title',
  'description',
  'projectId',
  'assigneeId',
  'status',
  'priority',
  'dueDate',
]
