export type UserSummary = {
  id: string
  name: string
  email?: string
  avatarUrl?: string | null
  role?: string
  jobTitle?: string
}

export type UserRole = 'admin' | 'manager' | 'member'

export type UserProfile = {
  id: string
  name: string
  email: string
  avatarUrl?: string | null
  role: string
  jobTitle: string
  bio: string | null
  joinedAt: string
}

export type NotificationPreferences = {
  taskUpdates: boolean
  chatMentions: boolean
  projectUpdates: boolean
  fileUpdates: boolean
  weeklyDigest: boolean
}

export type UserSettings = {
  notificationPreferences: NotificationPreferences
}

export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived'

export type Project = {
  id: string
  name: string
  description?: string | null
  status: ProjectStatus
  progress: number
  owner?: UserSummary | null
  members: UserSummary[]
  updatedAt?: string
}

export type TaskStatus = 'todo' | 'in_progress' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high'

export type Task = {
  id: string
  title: string
  description?: string | null
  status: TaskStatus
  priority: TaskPriority
  assignee?: UserSummary | null
  dueDate?: string | null
  projectId?: string
  completedAt?: string | null
  position: number
}

export type DashboardUrgentTask = Task & {
  projectName: string | null
}

export type DashboardSummary = {
  activeProjects: number
  totalProjects: number
  openTasks: number
  completedTasksThisWeek: number
  urgentTaskCount: number
  urgentTasks: DashboardUrgentTask[]
}

export type ActivityType =
  | 'task_completed'
  | 'task_moved'
  | 'task_created'
  | 'task_updated'
  | 'task_assigned'
  | 'comment'
  | 'file_uploaded'
  | 'project_created'
  | 'project_updated'
  | 'project_archived'

export type ActivityItem = {
  id: string
  type: ActivityType
  actor: UserSummary
  message: string
  context?: string | null
  createdAt: string
}

export type ConversationType = 'personal' | 'group'

export type ConversationSummary = {
  id: string
  type: ConversationType
  title: string
  participants: UserSummary[]
  lastMessage: string | null
  updatedAt: string
  unreadCount: number
}

export type Conversation = ConversationSummary

export type Message = {
  id: string
  conversationId: string
  sender: UserSummary
  content: string
  createdAt: string
}

export type FileKind =
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'pdf'
  | 'image'
  | 'archive'
  | 'other'

export type FileItem = {
  id: string
  name: string
  mimeType: string
  size: number
  kind: FileKind
  owner: UserSummary
  uploadedAt: string
  projectId: string | null
}

export type NotificationType = 'task' | 'chat' | 'project' | 'file' | 'system'

export type NotificationItem = {
  id: string
  type: NotificationType
  title: string
  message?: string | null
  isRead: boolean
  createdAt: string
  targetUrl?: string | null
}
