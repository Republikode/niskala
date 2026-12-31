import Link from 'next/link'
import { UsersRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { PROJECT_STATUS_BADGE_VARIANT, PROJECT_STATUS_LABEL } from '@/lib/constants/projects'
import { formatRelativeTime } from '@/lib/format/date'
import type { Project, ProjectStatus } from '@/types'

const PROGRESS_TONE: Record<ProjectStatus, string> = {
  active: 'bg-primary',
  on_hold: 'bg-warning',
  completed: 'bg-success',
  archived: 'bg-muted-foreground',
}

// Clicking anywhere on the card follows the title link: the link's ::after
// stretches over the card, so the whole surface is one keyboard-friendly target.
export function ProjectCard({ project }: { project: Project }) {
  const owner = project.owner ?? null
  const otherMembers = project.members.filter((member) => member.id !== owner?.id)
  const visibleMembers = otherMembers.slice(0, 3)
  const hiddenCount = otherMembers.length - visibleMembers.length

  return (
    <li className="h-full">
      <Card className="relative flex h-full flex-col gap-4 p-5 transition-colors hover:border-foreground/25 focus-within:border-foreground/25">
        <div className="flex items-center justify-between gap-3">
          <Badge variant={PROJECT_STATUS_BADGE_VARIANT[project.status]}>
            {PROJECT_STATUS_LABEL[project.status]}
          </Badge>
          {project.updatedAt ? (
            <p className="text-xs leading-4 text-muted-foreground">
              Diperbarui {formatRelativeTime(project.updatedAt)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-base leading-6 font-semibold tracking-tight text-foreground">
            <Link
              href={`/projects/${project.id}`}
              className="rounded-control after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
            >
              {project.name}
            </Link>
          </h2>
          <p className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground text-pretty">
            {project.description || 'Belum ada deskripsi untuk proyek ini.'}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-muted-foreground">Progres</span>
            <span className="font-semibold tabular-nums text-foreground">{project.progress}%</span>
          </div>
          <Progress
            value={project.progress}
            label={`Progres proyek ${project.name}`}
            indicatorClassName={PROGRESS_TONE[project.status]}
          />
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={owner?.name ?? '?'} size="sm" />
            <div className="flex min-w-0 flex-col">
              <span className="text-xs leading-4 text-muted-foreground">Pemilik</span>
              <span className="truncate text-sm leading-5 font-medium text-foreground">
                {owner?.name ?? 'Belum ditentukan'}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {visibleMembers.length > 0 ? (
              <div className="flex -space-x-2" aria-hidden>
                {visibleMembers.map((member) => (
                  <Avatar
                    key={member.id}
                    name={member.name}
                    size="sm"
                    className="ring-2 ring-surface"
                  />
                ))}
                {hiddenCount > 0 ? (
                  <span className="grid size-8 place-items-center rounded-full border border-border bg-muted text-xs font-medium text-muted-foreground ring-2 ring-surface">
                    +{hiddenCount}
                  </span>
                ) : null}
              </div>
            ) : null}
            <span className="inline-flex items-center gap-1 text-xs leading-4 text-muted-foreground">
              <UsersRound aria-hidden className="size-3.5" />
              {project.members.length}
              <span className="sr-only"> anggota</span>
            </span>
          </div>
        </div>
      </Card>
    </li>
  )
}
