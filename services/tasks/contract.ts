import type { ListParams, Paginated, Task, TaskPriority, TaskStatus } from '@/types'

export type ListTasksParams = ListParams & {
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string
  projectId?: string
}

export type CreateTaskInput = {
  title: string
  description?: string | null
  status: TaskStatus
  priority: TaskPriority
  assigneeId?: string | null
  projectId: string
  dueDate?: string | null
}

export type UpdateTaskInput = CreateTaskInput

export type MoveTaskInput = {
  status: TaskStatus
  // Zero-based index within the target status column.
  position: number
}

// Endpoints:
// GET|POST /tasks
// GET|PATCH /tasks/{id}
// PATCH /tasks/{id}/status
// PATCH /tasks/{id}/move
export interface TaskService {
  list(params?: ListTasksParams): Promise<Paginated<Task>>
  getById(id: string): Promise<Task>
  create(input: CreateTaskInput): Promise<Task>
  update(id: string, input: UpdateTaskInput): Promise<Task>
  updateStatus(id: string, status: TaskStatus): Promise<Task>
  move(id: string, input: MoveTaskInput): Promise<Task>
}
