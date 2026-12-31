'use client'

import { useCallback, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowRight,
  ListChecks,
  Pencil,
  Plus,
} from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { TaskDueDate, TaskPriorityBadge } from '@/features/tasks/task-meta'
import { TaskFormDialog } from '@/features/tasks/task-form-dialog'
import { PROJECT_STATUS_BADGE_VARIANT, PROJECT_STATUS_LABEL } from '@/lib/constants/projects'
import { TASK_STATUS_LABEL } from '@/lib/constants/tasks'
import { formatRelativeTime } from '@/lib/format/date'
import { cn } from '@/lib/utils'
import type { ActivityItem, Project, ProjectStatus, Task, UserSummary } from '@/types'

import { ArchiveProjectDialog } from './archive-project-dialog'
import { ProjectFormDialog } from './project-form-dialog'

type ProjectDetailViewProps = {
  project: Project
  tasks: Task[]
  activities: ActivityItem[]
  users: UserSummary[]
  currentUserId: string
  renderedAt: string
}

type NoticeState = { variant: 'success' | 'error'; message: string }

const PROGRESS_TONE: Record<ProjectStatus, string> = {
  active: 'bg-primary',
  on_hold: 'bg-warning',
  completed: 'bg-success',
  archived: 'bg-muted-foreground',
}

export function ProjectDetailView({
  project,
  tasks,
  activities,
  users,
  currentUserId,
  renderedAt,
}: ProjectDetailViewProps) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [editOpen, setEditOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [taskDialogOpen, setTaskDialogOpen] = useState(false)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const now = new Date(renderedAt)

  const dismissNotice = useCallback(() => setNotice(null), [])

  function refresh() {
    startRefresh(() => {
      router.refresh()
    })
  }

  function handleProjectSaved(saved: Project) {
    setEditOpen(false)
    setNotice({
      variant: 'success',
      message: `Perubahan proyek “${saved.name}” sudah tersimpan.`,
    })
    refresh()
  }

  function handleArchived(archived: Project) {
    setArchiveOpen(false)
    setNotice({ variant: 'success', message: `Proyek “${archived.name}” sudah diarsipkan.` })
    refresh()
  }

  function handleTaskSaved(task: Task, mode: 'create' | 'edit') {
    setTaskDialogOpen(false)
    setNotice({
      variant: 'success',
      message:
        mode === 'create'
          ? `Tugas “${task.title}” berhasil dibuat.`
          : `Perubahan tugas “${task.title}” sudah tersimpan.`,
    })
    refresh()
  }

  const doneCount = tasks.filter((task) => task.status === 'done').length
  const inProgressCount = tasks.filter((task) => task.status === 'in_progress').length
  const todoCount = tasks.filter((task) => task.status === 'todo').length
  const isArchived = project.status === 'archived'

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <nav aria-label="Remah roti">
        <Link
          href="/projects"
          className="inline-flex h-9 items-center gap-1.5 rounded-control px-2 -ml-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Semua proyek
        </Link>
      </nav>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant={PROJECT_STATUS_BADGE_VARIANT[project.status]}>
              {PROJECT_STATUS_LABEL[project.status]}
            </Badge>
            {project.updatedAt ? (
              <span className="text-xs leading-4 text-muted-foreground">
                Diperbarui {formatRelativeTime(project.updatedAt, now)}
              </span>
            ) : null}
            {refreshing ? <Spinner className="size-4" label="Memuat ulang proyek" /> : null}
          </div>
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            {project.name}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground">
            {project.description || 'Belum ada deskripsi untuk proyek ini.'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil aria-hidden className="size-4" />
            Ubah proyek
          </Button>
          {isArchived ? null : (
            <Button
              variant="outline"
              className="border-danger/30 text-danger hover:bg-danger-soft"
              onClick={() => setArchiveOpen(true)}
            >
              <Archive aria-hidden className="size-4" />
              Arsipkan
            </Button>
          )}
        </div>
      </header>

      {notice ? (
        <Notice
          variant={notice.variant}
          onDismiss={dismissNotice}
          autoHideMs={notice.variant === 'success' ? 5000 : undefined}
        >
          {notice.message}
        </Notice>
      ) : null}

      {isArchived ? (
        <Notice variant="info" title="Proyek ini sudah diarsipkan">
          Tugasnya masih bisa dibuka di papan Tasks. Ubah status proyek lewat Ubah proyek untuk
          mengaktifkannya kembali.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader className="items-center">
              <div className="flex flex-col gap-1">
                <CardTitle>Progres proyek</CardTitle>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Ringkasan kemajuan proyek dan sebaran tugasnya.
                </p>
              </div>
              <p className="text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                {project.progress}
                <span className="text-lg text-muted-foreground">%</span>
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 pt-4">
              <Progress
                value={project.progress}
                label={`Progres proyek ${project.name}`}
                indicatorClassName={PROGRESS_TONE[project.status]}
              />
              <dl className="grid grid-cols-3 gap-3">
                <StatCell label="To Do" value={todoCount} />
                <StatCell label="In Progress" value={inProgressCount} />
                <StatCell
                  label="Done"
                  value={doneCount}
                  caption={tasks.length > 0 ? `dari ${tasks.length} tugas` : undefined}
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle>Tugas proyek</CardTitle>
                <Badge variant="neutral">{tasks.length}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setTaskDialogOpen(true)}>
                  <Plus aria-hidden className="size-4" />
                  Tambah tugas
                </Button>
                <Link
                  href={`/tasks?project=${encodeURIComponent(project.id)}`}
                  className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'px-2.5')}
                >
                  Lihat di papan
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            </CardHeader>

            <CardContent className="pt-3">
              {tasks.length === 0 ? (
                <EmptyState
                  icon={ListChecks}
                  title="Belum ada tugas di proyek ini"
                  description="Tambahkan tugas pertama agar progres dan papan Tasks proyek ini mulai terisi."
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {tasks.map((task) => (
                    <ProjectTaskRow key={task.id} task={task} projectId={project.id} now={now} />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Anggota</CardTitle>
              <Badge variant="neutral">{project.members.length}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-3">
              {project.owner ? (
                <div className="flex items-center gap-3 rounded-control border border-border bg-muted px-3 py-2.5">
                  <Avatar name={project.owner.name} size="md" />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm leading-5 font-medium text-foreground">
                      {project.owner.name}
                    </span>
                    <span className="text-xs leading-4 text-pretty text-muted-foreground">
                      Pemilik proyek
                      {project.owner.jobTitle ? ` · ${project.owner.jobTitle}` : ''}
                    </span>
                  </div>
                </div>
              ) : null}

              {project.members.length === 0 ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Belum ada anggota yang ditambahkan ke proyek ini.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {project.members.map((member) => (
                    <li key={member.id} className="flex items-center gap-2.5">
                      <Avatar name={member.name} size="sm" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm leading-5 font-medium text-foreground">
                          {member.name}
                        </span>
                        <span className="truncate text-xs leading-4 text-muted-foreground">
                          {member.jobTitle ?? member.role ?? 'Anggota tim'}
                        </span>
                      </div>
                      {member.id === project.owner?.id ? (
                        <span className="text-xs leading-4 text-muted-foreground">Pemilik</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Aktivitas</CardTitle>
              <p className="w-full text-sm leading-relaxed text-muted-foreground">
                Perubahan terbaru di proyek ini.
              </p>
            </CardHeader>
            <CardContent className="pt-3">
              {activities.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="Belum ada aktivitas"
                  description="Setiap perubahan proyek dan tugasnya akan tercatat di sini."
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {activities.map((activity) => (
                    <li key={activity.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <Avatar name={activity.actor.name} size="sm" className="mt-0.5" />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {activity.actor.name}
                          </span>{' '}
                          {activity.message}
                        </p>
                        <p className="text-xs leading-4 text-muted-foreground">
                          <time dateTime={activity.createdAt}>
                            {formatRelativeTime(activity.createdAt, now)}
                          </time>
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        project={project}
        users={users}
        currentUserId={currentUserId}
        onSaved={handleProjectSaved}
      />

      <ArchiveProjectDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        project={project}
        onArchived={handleArchived}
      />

      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        defaults={{ projectId: project.id, status: 'todo' }}
        projects={[project]}
        users={users}
        currentUserId={currentUserId}
        onSaved={handleTaskSaved}
      />
    </div>
  )
}

function StatCell({
  label,
  value,
  caption,
}: {
  label: string
  value: number
  caption?: string
}) {
  return (
    <div className="flex flex-col gap-0.5 rounded-control border border-border bg-background px-3 py-2.5">
      <dt className="text-xs leading-4 font-medium text-muted-foreground">{label}</dt>
      <dd className="text-xl leading-7 font-semibold tabular-nums text-foreground">{value}</dd>
      {caption ? <dd className="text-xs leading-4 text-muted-foreground">{caption}</dd> : null}
    </div>
  )
}

function ProjectTaskRow({
  task,
  projectId,
  now,
}: {
  task: Task
  projectId: string
  now: Date
}) {
  const done = task.status === 'done'

  return (
    <li>
      <Link
        href={`/tasks?project=${encodeURIComponent(projectId)}&task=${encodeURIComponent(task.id)}`}
        className="group -mx-2 flex items-start gap-3 rounded-control px-2 py-3 transition-colors first:pt-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden
          className={cn(
            'mt-1.5 size-2 shrink-0 rounded-full',
            done ? 'bg-success' : task.status === 'in_progress' ? 'bg-warning' : 'bg-muted-foreground',
          )}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p
            className={cn(
              'text-sm leading-5 font-medium text-pretty text-foreground',
              done && 'text-muted-foreground line-through decoration-border',
            )}
          >
            {task.title}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs leading-4 text-muted-foreground">
              {TASK_STATUS_LABEL[task.status]}
            </span>
            <span aria-hidden className="text-xs text-muted-foreground">
              ·
            </span>
            <TaskDueDate dueDate={task.dueDate} now={now} done={done} />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <TaskPriorityBadge priority={task.priority} className="hidden sm:inline-flex" />
          {task.assignee ? (
            <Avatar name={task.assignee.name} size="sm" />
          ) : (
            <span className="grid size-8 place-items-center rounded-full border border-dashed border-border text-xs text-muted-foreground">
              <span className="sr-only">Belum ditugaskan</span>
              <span aria-hidden>—</span>
            </span>
          )}
        </div>
      </Link>
    </li>
  )
}
