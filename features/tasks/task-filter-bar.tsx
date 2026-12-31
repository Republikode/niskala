'use client'

import { CircleCheck, X } from 'lucide-react'

import { SearchInput } from '@/components/shared/search-input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { TASK_PRIORITIES, TASK_PRIORITY_LABEL } from '@/lib/constants/tasks'
import type { Project, TaskPriority, UserSummary } from '@/types'

export type TaskFilters = {
  search: string
  priority: TaskPriority | ''
  assigneeId: string
  projectId: string
}

type TaskFilterBarProps = {
  filters: TaskFilters
  searchInput: string
  onSearchChange: (value: string) => void
  onChange: (next: Partial<TaskFilters>) => void
  onReset: () => void
  projects: Project[]
  users: UserSummary[]
  pending: boolean
  summary: string
  moveMessage: string | null
}

export function TaskFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onChange,
  onReset,
  projects,
  users,
  pending,
  summary,
  moveMessage,
}: TaskFilterBarProps) {
  const hasFilters = Boolean(
    filters.search || filters.priority || filters.assigneeId || filters.projectId,
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput
          id="tasks-search"
          label="Cari tugas"
          placeholder="Cari judul atau deskripsi tugas…"
          value={searchInput}
          onChange={onSearchChange}
          className="w-full xl:min-w-64 xl:flex-1"
        />
        <div className="grid gap-2 sm:grid-cols-3 xl:flex xl:items-center">
          <Select
            aria-label="Filter prioritas"
            value={filters.priority}
            onChange={(event) => onChange({ priority: event.target.value as TaskPriority | '' })}
            className="xl:w-40"
          >
            <option value="">Semua prioritas</option>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABEL[priority]}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter penanggung jawab"
            value={filters.assigneeId}
            onChange={(event) => onChange({ assigneeId: event.target.value })}
            className="xl:w-48"
          >
            <option value="">Semua anggota</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter proyek"
            value={filters.projectId}
            onChange={(event) => onChange({ projectId: event.target.value })}
            className="xl:w-56"
          >
            <option value="">Semua proyek</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"
        >
          {pending ? <Spinner className="size-4" /> : null}
          {summary}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {moveMessage ? (
            <p
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-sm leading-5 font-medium text-success"
            >
              <CircleCheck aria-hidden className="size-4 shrink-0" />
              {moveMessage}
            </p>
          ) : null}
          {hasFilters ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary-hover underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-4" />
              Hapus filter
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
