import Link from 'next/link'
import {
  ArrowLeft,
  CalendarDays,
  FolderKanban,
  ListChecks,
  Mail,
  Pencil,
  type LucideIcon,
} from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TaskDueDate, TaskPriorityBadge, TaskStatusDot } from '@/features/tasks/task-meta'
import { PROJECT_STATUS_BADGE_VARIANT, PROJECT_STATUS_LABEL } from '@/lib/constants/projects'
import { formatShortDate } from '@/lib/format/date'
import type { Project, Task, UserProfile } from '@/types'

type MemberProfileViewProps = {
  member: UserProfile
  projects: Project[]
  tasks: Task[]
  isSelf: boolean
  renderedAt: string
}

const MAX_VISIBLE_TASKS = 5

export function MemberProfileView({
  member,
  projects,
  tasks,
  isSelf,
  renderedAt,
}: MemberProfileViewProps) {
  const now = new Date(renderedAt)
  const openTasks = tasks
    .filter((task) => task.status !== 'done')
    .sort((a, b) => {
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER
      return aDue - bDue || a.id.localeCompare(b.id)
    })
  const completedCount = tasks.length - openTasks.length
  const visibleTasks = openTasks.slice(0, MAX_VISIBLE_TASKS)
  const hiddenTaskCount = openTasks.length - visibleTasks.length

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <Link
          href="/team"
          className="inline-flex h-9 items-center gap-1.5 rounded-control px-2 -ml-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Kembali ke Tim
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <Avatar name={member.name} size="lg" className="size-16 text-lg" />
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
                    {member.name}
                  </h1>
                  <Badge variant="primary">{member.role}</Badge>
                  {isSelf ? <Badge variant="neutral">Kamu</Badge> : null}
                </div>
                <p className="text-base leading-relaxed text-muted-foreground">{member.jobTitle}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm leading-5 text-muted-foreground">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Mail aria-hidden className="size-3.5 shrink-0" />
                    <span className="break-all">{member.email}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays aria-hidden className="size-3.5 shrink-0" />
                    Bergabung {formatShortDate(member.joinedAt)}
                  </span>
                </div>
              </div>
            </div>

            {isSelf ? (
              <Link href="/profile" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                <Pencil aria-hidden className="size-4" />
                Edit profil
              </Link>
            ) : null}
          </div>

          <p className="text-sm leading-relaxed text-pretty text-muted-foreground sm:max-w-2xl">
            {member.bio || 'Anggota ini belum menuliskan bio singkat.'}
          </p>
        </div>
      </Card>

      <dl className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={FolderKanban} label="Proyek diikuti" value={projects.length} />
        <StatCard icon={ListChecks} label="Tugas terbuka" value={openTasks.length} />
        <StatCard icon={ListChecks} label="Tugas selesai" value={completedCount} />
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Proyek yang diikuti</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {projects.length === 0 ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Belum terdaftar di proyek mana pun.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {projects.map((project) => (
                  <li key={project.id}>
                    <Link
                      href={`/projects/${project.id}`}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-control px-2 py-2.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm leading-5 font-medium text-foreground">
                          {project.name}
                        </span>
                        <span className="text-xs leading-4 text-muted-foreground">
                          Progres {project.progress}%
                        </span>
                      </span>
                      <Badge variant={PROJECT_STATUS_BADGE_VARIANT[project.status]}>
                        {PROJECT_STATUS_LABEL[project.status]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tugas terbuka</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {openTasks.length === 0 ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Tidak ada tugas terbuka yang ditugaskan saat ini.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {visibleTasks.map((task) => (
                  <li key={task.id}>
                    <Link
                      href={
                        task.projectId
                          ? `/tasks?project=${encodeURIComponent(task.projectId)}&task=${encodeURIComponent(task.id)}`
                          : '/tasks'
                      }
                      className="-mx-2 flex flex-col gap-1.5 rounded-control px-2 py-2.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex items-start gap-2">
                        <TaskStatusDot status={task.status} className="mt-1.5" />
                        <span className="min-w-0 flex-1 text-sm leading-5 font-medium break-words text-foreground">
                          {task.title}
                        </span>
                        <TaskPriorityBadge priority={task.priority} />
                      </span>
                      <TaskDueDate dueDate={task.dueDate} now={now} className="pl-4" />
                    </Link>
                  </li>
                ))}
                {hiddenTaskCount > 0 ? (
                  <li className="pt-1">
                    <Link
                      href="/tasks"
                      className="inline-flex h-9 items-center rounded-control px-2 -ml-2 text-sm font-medium text-primary-hover underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      +{hiddenTaskCount} tugas terbuka lainnya
                    </Link>
                  </li>
                ) : null}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: number
}) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
      <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-muted-foreground">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="flex flex-col">
        <dt className="text-sm leading-5 text-muted-foreground">{label}</dt>
        <dd className="text-xl leading-7 font-semibold tabular-nums text-foreground">{value}</dd>
      </div>
    </div>
  )
}
