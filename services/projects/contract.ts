import type {
  ActivityItem,
  ListParams,
  Paginated,
  Project,
  ProjectStatus,
} from '@/types'

export type ListProjectsParams = ListParams & {
  status?: ProjectStatus
}

export type CreateProjectInput = {
  name: string
  description?: string | null
  status: ProjectStatus
  progress: number
  ownerId: string
  memberIds: string[]
}

export type UpdateProjectInput = CreateProjectInput

// Endpoints:
// GET|POST /projects
// GET|PATCH /projects/{id}
// POST /projects/{id}/archive
// GET /projects/{id}/activity
export interface ProjectService {
  list(params?: ListProjectsParams): Promise<Paginated<Project>>
  getById(id: string): Promise<Project>
  create(input: CreateProjectInput): Promise<Project>
  update(id: string, input: UpdateProjectInput): Promise<Project>
  archive(id: string): Promise<void>
  listActivity(id: string, params?: ListParams): Promise<Paginated<ActivityItem>>
}
