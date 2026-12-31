'use client'

import { useState, type CSSProperties } from 'react'
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { GripVertical, Plus } from 'lucide-react'

import { isTaskStatus, TASK_STATUSES, TASK_STATUS_LABEL } from '@/lib/constants/tasks'
import { cn } from '@/lib/utils'
import type { Task, TaskStatus } from '@/types'

import { TaskCard } from './task-card'
import { TaskStatusDot } from './task-meta'

type TaskBoardProps = {
  tasks: Task[]
  projectNames: Map<string, string>
  now: Date
  busyIds: Set<string>
  filtered: boolean
  onOpenTask: (task: Task) => void
  onChangeStatus: (task: Task, next: TaskStatus) => void
  onMoveTask: (task: Task, nextStatus: TaskStatus, position: number) => void
  onAddTask: (status: TaskStatus) => void
}

// Prefer the card under the pointer, then the column under it (so empty
// columns are drop targets). Keyboard dragging has no pointer, so closest
// corners over both cards and columns handles it.
const kanbanCollisionDetection: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCorners(args)

  const taskContainers = args.droppableContainers.filter(
    (container) => container.data.current?.type === 'task',
  )
  const columnContainers = args.droppableContainers.filter(
    (container) => container.data.current?.type === 'column',
  )

  const overTasks = pointerWithin({ ...args, droppableContainers: taskContainers })
  if (overTasks.length > 0) return overTasks

  const overColumns = pointerWithin({ ...args, droppableContainers: columnContainers })
  if (overColumns.length > 0) return overColumns

  return closestCorners(args)
}

// Columns come from TASK_STATUSES so the board follows the shared status config.
export function TaskBoard({
  tasks,
  projectNames,
  now,
  busyIds,
  filtered,
  onOpenTask,
  onChangeStatus,
  onMoveTask,
  onAddTask,
}: TaskBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeWidth, setActiveWidth] = useState<number | null>(null)
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null)
  // Hidden cards would make position updates ambiguous, so drag is off while
  // filters are active; the status menu stays available.
  const dragDisabled = filtered

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function resolveColumn(overId: UniqueIdentifier | null | undefined): TaskStatus | null {
    if (overId == null) return null
    const id = String(overId)
    if (isTaskStatus(id)) return id
    return tasks.find((task) => task.id === id)?.status ?? null
  }

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((candidate) => candidate.id === String(event.active.id))
    if (!task) return
    setActiveId(task.id)
    setActiveWidth(event.active.rect.current.initial?.width ?? null)
    setOverColumn(null)
  }

  function handleDragOver(event: DragOverEvent) {
    setOverColumn(resolveColumn(event.over?.id))
  }

  function resetDrag() {
    setActiveId(null)
    setActiveWidth(null)
    setOverColumn(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    const moving = tasks.find((task) => task.id === String(event.active.id))
    const over = event.over
    resetDrag()
    if (!moving || !over) return

    const overId = String(over.id)
    const overTask = isTaskStatus(overId)
      ? null
      : (tasks.find((task) => task.id === overId) ?? null)
    const targetStatus = isTaskStatus(overId) ? overId : overTask?.status
    if (!targetStatus) return

    const targetTasks = tasks.filter((task) => task.status === targetStatus)
    const currentIndex = tasks
      .filter((task) => task.status === moving.status)
      .findIndex((task) => task.id === moving.id)
    let targetPosition: number

    if (targetStatus === moving.status) {
      if (isTaskStatus(overId)) {
        targetPosition = targetTasks.length - 1
      } else {
        targetPosition = targetTasks.findIndex((task) => task.id === overId)
        if (targetPosition === -1) return
      }
    } else if (isTaskStatus(overId)) {
      targetPosition = targetTasks.length
    } else {
      const overIndex = targetTasks.findIndex((task) => task.id === overId)
      if (overIndex === -1) return
      const translated = event.active.rect.current.translated
      const after = translated
        ? translated.top + translated.height / 2 > over.rect.top + over.rect.height / 2
        : false
      targetPosition = overIndex + (after ? 1 : 0)
    }

    if (targetStatus === moving.status && targetPosition === currentIndex) return
    onMoveTask(moving, targetStatus, targetPosition)
  }

  const activeTask = activeId ? (tasks.find((task) => task.id === activeId) ?? null) : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={kanbanCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={resetDrag}
    >
      <div className="flex flex-col gap-3">
        {filtered ? (
          <p role="note" className="text-xs leading-4 text-muted-foreground">
            Seret kartu dinonaktifkan selama filter aktif agar urutan tugas yang tersembunyi tidak
            berubah. Hapus filter untuk memindahkan kartu dengan seret, atau gunakan menu status.
          </p>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3 md:items-start">
          {TASK_STATUSES.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={tasks.filter((task) => task.status === status)}
              projectNames={projectNames}
              now={now}
              busyIds={busyIds}
              filtered={filtered}
              dragDisabled={dragDisabled}
              highlighted={overColumn === status}
              onOpenTask={onOpenTask}
              onChangeStatus={onChangeStatus}
              onAddTask={onAddTask}
            />
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeTask ? (
          <div
            style={activeWidth ? { width: activeWidth } : undefined}
            className="pointer-events-none"
          >
            <TaskCard
              task={activeTask}
              projectName={
                activeTask.projectId ? (projectNames.get(activeTask.projectId) ?? null) : null
              }
              now={now}
              busy={false}
              overlay
              onOpen={onOpenTask}
              onChangeStatus={onChangeStatus}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

type TaskColumnProps = {
  status: TaskStatus
  tasks: Task[]
  projectNames: Map<string, string>
  now: Date
  busyIds: Set<string>
  filtered: boolean
  dragDisabled: boolean
  highlighted: boolean
  onOpenTask: (task: Task) => void
  onChangeStatus: (task: Task, next: TaskStatus) => void
  onAddTask: (status: TaskStatus) => void
}

function TaskColumn({
  status,
  tasks,
  projectNames,
  now,
  busyIds,
  filtered,
  dragDisabled,
  highlighted,
  onOpenTask,
  onChangeStatus,
  onAddTask,
}: TaskColumnProps) {
  const { setNodeRef } = useDroppable({
    id: status,
    data: { type: 'column', status },
    disabled: dragDisabled,
  })
  const headingId = `task-column-${status}`

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-card border border-border bg-muted/60 p-2.5 transition-[border-color,background-color,box-shadow]',
        highlighted && 'border-primary/60 bg-primary-soft/70 ring-2 ring-primary/25',
      )}
    >
      <header className="flex items-center justify-between gap-2 px-1.5 pt-1">
        <h2
          id={headingId}
          className="flex items-center gap-2 text-sm leading-5 font-semibold text-foreground"
        >
          <TaskStatusDot status={status} />
          {TASK_STATUS_LABEL[status]}
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-border bg-surface px-1.5 text-xs leading-none font-medium tabular-nums text-muted-foreground">
            {tasks.length}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => onAddTask(status)}
          aria-label={`Tambah tugas di ${TASK_STATUS_LABEL[status]}`}
          className="grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </header>

      <SortableContext
        id={status}
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        {tasks.length === 0 ? (
          <p
            className={cn(
              'rounded-control border border-dashed border-border bg-background/60 px-3 py-6 text-center text-xs leading-4 text-muted-foreground transition-colors',
              highlighted && 'border-primary/40 bg-primary-soft/50 text-primary-hover',
            )}
          >
            {filtered
              ? 'Tidak ada tugas yang cocok di kolom ini.'
              : 'Belum ada tugas di kolom ini.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                projectName={task.projectId ? (projectNames.get(task.projectId) ?? null) : null}
                now={now}
                busy={busyIds.has(task.id)}
                dragDisabled={dragDisabled}
                onOpenTask={onOpenTask}
                onChangeStatus={onChangeStatus}
              />
            ))}
          </ul>
        )}
      </SortableContext>
    </section>
  )
}

type SortableTaskCardProps = {
  task: Task
  projectName: string | null
  now: Date
  busy: boolean
  dragDisabled: boolean
  onOpenTask: (task: Task) => void
  onChangeStatus: (task: Task, next: TaskStatus) => void
}

function SortableTaskCard({
  task,
  projectName,
  now,
  busy,
  dragDisabled,
  onOpenTask,
  onChangeStatus,
}: SortableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: dragDisabled || busy,
    data: { type: 'task', status: task.status },
  })

  const style: CSSProperties = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition,
  }
  const handleDisabled = dragDisabled || busy

  return (
    <li ref={setNodeRef} style={style}>
      <TaskCard
        task={task}
        projectName={projectName}
        now={now}
        busy={busy}
        dragging={isDragging}
        onOpen={onOpenTask}
        onChangeStatus={onChangeStatus}
        dragHandle={
          <button
            type="button"
            {...attributes}
            {...listeners}
            disabled={handleDisabled}
            aria-label={
              dragDisabled
                ? `Seret tugas “${task.title}” nonaktif saat filter aktif`
                : `Seret tugas “${task.title}”`
            }
            className={cn(
              'grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              handleDisabled
                ? 'cursor-not-allowed opacity-40'
                : 'cursor-grab touch-manipulation hover:bg-muted hover:text-foreground active:cursor-grabbing',
            )}
          >
            <GripVertical aria-hidden className="size-4" />
          </button>
        }
      />
    </li>
  )
}
