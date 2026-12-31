import Link from 'next/link'
import { CircleCheck } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { TASK_PRIORITY_BADGE_VARIANT, TASK_PRIORITY_LABEL } from '@/lib/constants/tasks'
import { getDueInfo } from '@/lib/format/date'
import { cn } from '@/lib/utils'
import type { DashboardUrgentTask } from '@/types'

type UrgentTasksCardProps = {
  tasks: DashboardUrgentTask[]
  totalCount: number
}

export function UrgentTasksCard({ tasks, totalCount }: UrgentTasksCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2.5">
          <CardTitle>Tugas mendesak</CardTitle>
          {totalCount > 0 ? <Badge variant="primary">{totalCount}</Badge> : null}
        </div>
        <p className="w-full text-sm leading-relaxed text-muted-foreground">
          Tugas milikmu yang terlambat atau jatuh tempo dalam 48 jam ke depan.
        </p>
      </CardHeader>

      <CardContent className="flex-1 pt-3">
        {tasks.length === 0 ? (
          <EmptyState
            icon={CircleCheck}
            title="Tidak ada tugas mendesak"
            description="Semua tugasmu masih dalam kendali. Waktu yang tepat untuk mengejar pekerjaan lain."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {tasks.map((task) => (
              <UrgentTaskRow key={task.id} task={task} />
            ))}
          </ul>
        )}
      </CardContent>

      <CardFooter>
        <Link
          href="/tasks"
          className="inline-flex h-11 items-center gap-1.5 rounded-control text-sm font-medium text-primary-hover underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Lihat semua tugas
        </Link>
      </CardFooter>
    </Card>
  )
}

function UrgentTaskRow({ task }: { task: DashboardUrgentTask }) {
  const due = getDueInfo(task.dueDate)
  const overdue = due?.tone === 'overdue'

  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm leading-5 font-medium text-pretty text-foreground">{task.title}</p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-4 text-muted-foreground">
          {task.projectName ? <span>{task.projectName}</span> : null}
          {task.projectName && due ? <span aria-hidden>·</span> : null}
          {due ? (
            <span className={cn('font-medium', overdue ? 'text-danger' : 'text-foreground')}>
              {due.label}
            </span>
          ) : null}
        </p>
      </div>

      <Badge variant={TASK_PRIORITY_BADGE_VARIANT[task.priority]} className="mt-0.5 shrink-0">
        {TASK_PRIORITY_LABEL[task.priority]}
      </Badge>
    </li>
  )
}
