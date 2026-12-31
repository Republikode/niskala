'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ListChecks, Plus, SearchX } from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import { useSyncedState } from '@/hooks/use-synced-state'
import { TASK_STATUS_LABEL } from '@/lib/constants/tasks'
import { cn } from '@/lib/utils'
import type { Project, Task, TaskStatus, UserSummary } from '@/types'

import { changeTaskStatusAction, moveTaskAction, type TaskActionState } from './actions'
import { moveTaskInTasks } from './order'
import { TaskBoard } from './task-board'
import { TaskDetailPanel } from './task-detail-panel'
import { TaskFilterBar, type TaskFilters } from './task-filter-bar'
import { TaskFormDialog } from './task-form-dialog'

export type { TaskFilters }

type TaskDialogState =
  | { mode: 'create'; defaults?: { status?: TaskStatus; projectId?: string } }
  | { mode: 'edit'; task: Task }
  | null

type NoticeState = { variant: 'success' | 'error'; message: string }

type TasksViewProps = {
  tasks: Task[]
  projects: Project[]
  users: UserSummary[]
  currentUserId: string
  filters: TaskFilters
  initialSelectedTask: Task | null
  renderedAt: string
}

const SEARCH_DEBOUNCE_MS = 350
const MOVE_MESSAGE_MS = 4000

export function TasksView({
  tasks: serverTasks,
  projects,
  users,
  currentUserId,
  filters,
  initialSelectedTask,
  renderedAt,
}: TasksViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  // Local copy of the board: updated optimistically, replaced when the server
  // sends fresh data (filter change or router.refresh after a mutation).
  const [tasks, setTasks] = useSyncedState(serverTasks)
  const [panelFallback, setPanelFallback] = useSyncedState(initialSelectedTask)
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedTask?.id ?? null)
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set())
  const [actionError, setActionError] = useState<string | null>(null)
  const [moveMessage, setMoveMessage] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [dialog, setDialog] = useState<TaskDialogState>(null)

  const [searchInput, setSearchInput] = useState(filters.search)
  const [previousFilterSearch, setPreviousFilterSearch] = useState(filters.search)
  const [lastRequestedSearch, setLastRequestedSearch] = useState(filters.search)
  // Latest requested filters: updated immediately on interaction so a pending
  // debounce or filter change builds on the newest values instead of stale props.
  const [query, setQuery] = useState<TaskFilters>(filters)
  const [previousFilters, setPreviousFilters] = useState(filters)

  if (filters !== previousFilters) {
    setPreviousFilters(filters)
    setQuery(filters)
  }

  // Adopt URL changes that did not come from our own debounced typing (e.g. Back).
  if (filters.search !== previousFilterSearch) {
    setPreviousFilterSearch(filters.search)
    if (filters.search !== lastRequestedSearch.trim()) {
      setSearchInput(filters.search)
    }
  }

  const now = new Date(renderedAt)
  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  const hasFilters = Boolean(
    query.search || query.priority || query.assigneeId || query.projectId,
  )

  const dismissNotice = useCallback(() => setNotice(null), [])
  const dismissActionError = useCallback(() => setActionError(null), [])

  useEffect(() => {
    if (!moveMessage) return
    const timer = window.setTimeout(() => setMoveMessage(null), MOVE_MESSAGE_MS)
    return () => window.clearTimeout(timer)
  }, [moveMessage])

  const navigate = useCallback(
    (next: Partial<TaskFilters>) => {
      const merged: TaskFilters = {
        search: (next.search ?? query.search).trim(),
        priority: next.priority ?? query.priority,
        assigneeId: next.assigneeId ?? query.assigneeId,
        projectId: next.projectId ?? query.projectId,
      }
      setQuery(merged)

      const params = new URLSearchParams()
      if (merged.search) params.set('q', merged.search)
      if (merged.priority) params.set('priority', merged.priority)
      if (merged.assigneeId) params.set('assignee', merged.assigneeId)
      if (merged.projectId) params.set('project', merged.projectId)
      if (selectedId) params.set('task', selectedId)

      const queryString = params.toString()
      startTransition(() => {
        router.replace(queryString ? `/tasks?${queryString}` : '/tasks', { scroll: false })
      })
    },
    [query, selectedId, router],
  )

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === query.search) return
    const timer = window.setTimeout(() => {
      setLastRequestedSearch(trimmed)
      navigate({ search: trimmed })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput, query.search, navigate])

  function resetFilters() {
    setSearchInput('')
    setLastRequestedSearch('')
    navigate({ search: '', priority: '', assigneeId: '', projectId: '' })
  }

  function matchesFilters(task: Task): boolean {
    if (query.priority && task.priority !== query.priority) return false
    if (query.assigneeId && task.assignee?.id !== query.assigneeId) return false
    if (query.projectId && task.projectId !== query.projectId) return false
    const search = query.search.trim().toLowerCase()
    if (search) {
      const haystack = `${task.title} ${task.description ?? ''}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    return true
  }

  function syncTaskParam(taskId: string | null) {
    const url = new URL(window.location.href)
    if (taskId) url.searchParams.set('task', taskId)
    else url.searchParams.delete('task')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
  }

  function openTask(task: Task) {
    setSelectedId(task.id)
    setPanelFallback(task)
    syncTaskParam(task.id)
  }

  function closePanel() {
    setSelectedId(null)
    syncTaskParam(null)
  }

  function openCreate(status?: TaskStatus) {
    setDialog({
      mode: 'create',
      defaults: { status, projectId: filters.projectId || undefined },
    })
  }

  function handleEditFromPanel(task: Task) {
    closePanel()
    setDialog({ mode: 'edit', task })
  }

  async function persistTaskMove(
    task: Task,
    nextStatus: TaskStatus,
    nextPosition: number,
    save: () => Promise<TaskActionState>,
  ) {
    if (busyIds.has(task.id)) return

    const previousStatus = task.status
    const previousPosition = tasks
      .filter((candidate) => candidate.status === task.status)
      .findIndex((candidate) => candidate.id === task.id)
    if (previousStatus === nextStatus && previousPosition === nextPosition) return

    setActionError(null)
    setMoveMessage(null)
    setBusyIds((prev) => new Set(prev).add(task.id))

    // Optimistic move: the card changes column/position immediately and is
    // rolled back to the last confirmed slot if the service rejects the change.
    const optimisticCompletedAt = nextStatus === 'done' ? new Date().toISOString() : null
    setTasks((prev) =>
      moveTaskInTasks(prev, task.id, nextStatus, nextPosition, {
        completedAt: optimisticCompletedAt,
      }),
    )
    setPanelFallback((prev) =>
      prev && prev.id === task.id
        ? { ...prev, status: nextStatus, completedAt: optimisticCompletedAt }
        : prev,
    )

    let result: TaskActionState
    try {
      result = await save()
    } catch {
      result = {
        ok: false,
        message: 'Perubahan tugas belum bisa disimpan. Periksa koneksi lalu coba lagi.',
      }
    }

    setBusyIds((prev) => {
      const next = new Set(prev)
      next.delete(task.id)
      return next
    })

    if (!result.ok) {
      setTasks((prev) =>
        moveTaskInTasks(prev, task.id, previousStatus, previousPosition, {
          completedAt: task.completedAt ?? null,
        }),
      )
      setPanelFallback((prev) =>
        prev && prev.id === task.id
          ? { ...prev, status: previousStatus, completedAt: task.completedAt ?? null }
          : prev,
      )
      setActionError(
        result.message ?? 'Perubahan tugas belum bisa disimpan. Coba lagi beberapa saat lagi.',
      )
      router.refresh()
      return
    }

    const savedTask = result.task
    setTasks((prev) => prev.map((candidate) => (candidate.id === task.id ? savedTask : candidate)))
    setPanelFallback((prev) => (prev && prev.id === task.id ? savedTask : prev))
    setMoveMessage(
      `Tugas “${savedTask.title}” dipindahkan ke ${TASK_STATUS_LABEL[savedTask.status]}.`,
    )
    router.refresh()
  }

  function handleStatusChange(task: Task, nextStatus: TaskStatus) {
    if (task.status === nextStatus || busyIds.has(task.id)) return
    const nextPosition = tasks.filter((candidate) => candidate.status === nextStatus).length
    return persistTaskMove(task, nextStatus, nextPosition, () =>
      changeTaskStatusAction(task.id, nextStatus),
    )
  }

  function handleMoveTask(task: Task, nextStatus: TaskStatus, nextPosition: number) {
    return persistTaskMove(task, nextStatus, nextPosition, () =>
      moveTaskAction(task.id, nextStatus, nextPosition),
    )
  }

  function handleTaskSaved(task: Task, mode: 'create' | 'edit') {
    setDialog(null)
    setNotice({
      variant: 'success',
      message:
        mode === 'create'
          ? `Tugas “${task.title}” berhasil dibuat.`
          : `Perubahan tugas “${task.title}” sudah tersimpan.`,
    })
    setTasks((prev) => {
      const exists = prev.some((candidate) => candidate.id === task.id)
      if (!matchesFilters(task)) {
        return exists ? prev.filter((candidate) => candidate.id !== task.id) : prev
      }
      if (exists) return prev.map((candidate) => (candidate.id === task.id ? task : candidate))
      return mode === 'create' ? [...prev, task] : prev
    })
    router.refresh()
  }

  const selectedTask = selectedId
    ? (tasks.find((task) => task.id === selectedId) ??
      (panelFallback?.id === selectedId ? panelFallback : null))
    : null
  const selectedProject =
    selectedTask?.projectId
      ? (projects.find((project) => project.id === selectedTask.projectId) ?? null)
      : null

  const summary = pending
    ? 'Memuat tugas…'
    : tasks.length === 0
      ? hasFilters
        ? 'Tidak ada tugas yang cocok'
        : 'Belum ada tugas'
      : `${tasks.length} tugas${hasFilters ? ' sesuai filter' : ''}`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            Tasks
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            Tugas pribadi dan papan Kanban. Seret kartu untuk mengubah status dan urutan, atau
            gunakan menu status pada kartu.
          </p>
        </div>
        <Button className="self-start sm:self-auto" onClick={() => openCreate()}>
          <Plus aria-hidden className="size-4" />
          Tugas baru
        </Button>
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

      {actionError ? (
        <Notice variant="error" title="Perubahan dibatalkan" onDismiss={dismissActionError}>
          {actionError}
        </Notice>
      ) : null}

      <TaskFilterBar
        filters={query}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onChange={navigate}
        onReset={resetFilters}
        projects={projects}
        users={users}
        pending={pending}
        summary={summary}
        moveMessage={moveMessage}
      />

      <div
        aria-busy={pending || undefined}
        className={cn('transition-opacity', pending && 'opacity-60')}
      >
        {tasks.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="Tidak ada tugas yang cocok"
              description="Coba kata kunci lain atau longgarkan filter prioritas, penanggung jawab, dan proyek."
              action={
                <Button variant="outline" onClick={resetFilters}>
                  Hapus filter
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={ListChecks}
              title="Belum ada tugas"
              description={
                projects.length === 0
                  ? 'Setiap tugas perlu proyek. Buat proyek lebih dulu, lalu tambahkan tugas pertamamu.'
                  : 'Papan ini masih kosong. Buat tugas pertama untuk mulai mengerjakan proyek tim.'
              }
              action={
                projects.length === 0 ? (
                  <Link href="/projects" className={buttonVariants({ variant: 'primary' })}>
                    Buka Proyek
                  </Link>
                ) : (
                  <Button onClick={() => openCreate()}>
                    <Plus aria-hidden className="size-4" />
                    Tugas baru
                  </Button>
                )
              }
              className="py-14"
            />
          )
        ) : (
          <TaskBoard
            tasks={tasks}
            projectNames={projectNames}
            now={now}
            busyIds={busyIds}
            filtered={hasFilters}
            onOpenTask={openTask}
            onChangeStatus={handleStatusChange}
            onMoveTask={handleMoveTask}
            onAddTask={openCreate}
          />
        )}
      </div>

      <TaskDetailPanel
        task={selectedTask}
        project={selectedProject}
        now={now}
        busy={selectedTask ? busyIds.has(selectedTask.id) : false}
        onClose={closePanel}
        onEdit={handleEditFromPanel}
        onChangeStatus={handleStatusChange}
      />

      <TaskFormDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
        task={dialog?.mode === 'edit' ? dialog.task : null}
        defaults={dialog?.mode === 'create' ? dialog.defaults : undefined}
        projects={projects}
        users={users}
        currentUserId={currentUserId}
        onSaved={handleTaskSaved}
      />
    </div>
  )
}
