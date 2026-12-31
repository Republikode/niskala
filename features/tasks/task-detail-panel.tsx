'use client'

import Link from 'next/link'
import { FolderKanban, Pencil } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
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
import { formatClockTime, formatShortDate } from '@/lib/format/date'
import type { Project, Task, TaskStatus } from '@/types'

import { TaskDueDate, TaskPriorityBadge } from './task-meta'
import { TaskStatusMenu } from './task-status-menu'

type TaskDetailPanelProps = {
  task: Task | null
  project: Project | null
  now: Date
  busy: boolean
  onClose: () => void
  onEdit: (task: Task) => void
  onChangeStatus: (task: Task, next: TaskStatus) => void
}

export function TaskDetailPanel({
  task,
  project,
  now,
  busy,
  onClose,
  onEdit,
  onChangeStatus,
}: TaskDetailPanelProps) {
  if (!task) return null

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent variant="panel">
        <DialogHeader>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {project ? (
              <Link
                href={`/projects/${project.id}`}
                className="inline-flex min-h-6 w-fit max-w-full items-center gap-1.5 rounded-control text-xs leading-4 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <FolderKanban aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{project.name}</span>
              </Link>
            ) : (
              <span className="text-xs leading-4 font-medium text-muted-foreground">Tanpa proyek</span>
            )}
            <DialogTitle className="text-xl leading-7 break-words">{task.title}</DialogTitle>
          </div>
          <DialogCloseButton />
        </DialogHeader>

        <DialogBody className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-sm leading-5 font-medium text-foreground">Status</p>
            <TaskStatusMenu
              variant="pill"
              status={task.status}
              taskTitle={task.title}
              busy={busy}
              onChange={(next) => onChangeStatus(task, next)}
            />
            <p className="text-xs leading-4 text-muted-foreground">
              Pilih status baru untuk memindahkan tugas ke kolom lain di papan.
            </p>
          </div>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm leading-5 font-semibold text-foreground">Deskripsi</h3>
            {task.description ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-pretty text-muted-foreground">
                {task.description}
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Belum ada deskripsi untuk tugas ini.
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2.5">
            <h3 className="text-sm leading-5 font-semibold text-foreground">Detail</h3>
            <dl className="flex flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-background">
              <DetailRow label="Prioritas">
                <TaskPriorityBadge priority={task.priority} />
              </DetailRow>

              <DetailRow label="Penanggung jawab">
                {task.assignee ? (
                  <span className="flex items-center gap-2.5">
                    <Avatar name={task.assignee.name} size="sm" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm leading-5 font-medium text-foreground">
                        {task.assignee.name}
                      </span>
                      <span className="truncate text-xs leading-4 text-muted-foreground">
                        {task.assignee.jobTitle ?? 'Anggota tim'}
                      </span>
                    </span>
                  </span>
                ) : (
                  <span className="text-sm leading-5 text-muted-foreground">Belum ditugaskan</span>
                )}
              </DetailRow>

              <DetailRow label="Tenggat">
                <TaskDueDate
                  dueDate={task.dueDate}
                  now={now}
                  done={task.status === 'done'}
                  className="text-sm"
                />
                {task.dueDate ? (
                  <span className="text-xs leading-4 text-muted-foreground">
                    {formatShortDate(task.dueDate)}, {formatClockTime(task.dueDate)} WITA
                  </span>
                ) : null}
              </DetailRow>

              <DetailRow label="Proyek">
                {project ? (
                  <Link
                    href={`/projects/${project.id}`}
                    className="max-w-full truncate rounded-control py-0.5 text-sm leading-5 font-medium text-primary-hover underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {project.name}
                  </Link>
                ) : (
                  <span className="text-sm leading-5 text-muted-foreground">Tanpa proyek</span>
                )}
              </DetailRow>

              {task.status === 'done' && task.completedAt ? (
                <DetailRow label="Selesai pada">
                  <span className="text-sm leading-5 text-foreground">
                    {formatShortDate(task.completedAt)}, {formatClockTime(task.completedAt)} WITA
                  </span>
                </DetailRow>
              ) : null}
            </dl>
          </section>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
          <Button onClick={() => onEdit(task)}>
            <Pencil aria-hidden className="size-4" />
            Ubah tugas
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
