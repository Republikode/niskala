import { getFileKind } from '@/lib/constants/library'
import type {
  ActivityItem,
  ConversationSummary,
  FileItem,
  Message,
  NotificationItem,
  Project,
  Task,
  UserSummary,
} from '@/types'

import type { ActivityRecord } from './fixtures/activities'
import type { ConversationRecord, MessageRecord } from './fixtures/conversations'
import type { FileRecord } from './fixtures/files'
import type { NotificationRecord } from './fixtures/notifications'
import type { ProjectRecord } from './fixtures/projects'
import type { TaskRecord } from './fixtures/tasks'
import { findMockUserById, toUserSummary } from './fixtures/users'

function requireUser(userId: string, owner: string): UserSummary {
  const user = findMockUserById(userId)
  if (!user) throw new Error(`Mock ${owner} references an unknown user "${userId}"`)
  return toUserSummary(user)
}

// DTO projections shared by every mock adapter so relations stay consistent.
export function toTask(record: TaskRecord): Task {
  const assignee = findMockUserById(record.assigneeId)
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    priority: record.priority,
    assignee: assignee ? toUserSummary(assignee) : null,
    dueDate: record.dueDate,
    projectId: record.projectId,
    completedAt: record.completedAt,
    position: record.position,
  }
}

export function toProject(record: ProjectRecord): Project {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    status: record.status,
    progress: record.progress,
    owner: requireUser(record.ownerId, `project "${record.id}"`),
    members: record.memberIds.map((memberId) => requireUser(memberId, `project "${record.id}"`)),
    updatedAt: record.updatedAt,
  }
}

export function toActivityItem(record: ActivityRecord): ActivityItem {
  return {
    id: record.id,
    type: record.type,
    actor: requireUser(record.actorId, `activity "${record.id}"`),
    message: record.message,
    context: record.context,
    createdAt: record.createdAt,
  }
}

export function toConversationSummary(
  record: ConversationRecord,
  lastMessage: MessageRecord | null,
  viewerId: string,
): ConversationSummary {
  const participants = record.participantIds.map((participantId) =>
    requireUser(participantId, `conversation "${record.id}"`),
  )
  const otherParticipant = participants.find((participant) => participant.id !== viewerId)
  const title =
    record.type === 'group'
      ? (record.title ?? 'Grup tanpa nama')
      : (otherParticipant?.name ?? 'Percakapan pribadi')

  return {
    id: record.id,
    type: record.type,
    title,
    participants,
    lastMessage: lastMessage?.content ?? null,
    updatedAt: record.updatedAt,
    unreadCount: record.unreadCount,
  }
}

export function toMessage(record: MessageRecord): Message {
  return {
    id: record.id,
    conversationId: record.conversationId,
    sender: requireUser(record.senderId, `message "${record.id}"`),
    content: record.content,
    createdAt: record.createdAt,
  }
}

export function toFileItem(record: FileRecord): FileItem {
  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    size: record.size,
    kind: getFileKind(record.mimeType, record.name),
    owner: requireUser(record.ownerId, `file "${record.id}"`),
    uploadedAt: record.uploadedAt,
    projectId: record.projectId,
  }
}

export function toNotificationItem(record: NotificationRecord): NotificationItem {
  return {
    id: record.id,
    type: record.type,
    title: record.title,
    message: record.message,
    isRead: record.isRead,
    createdAt: record.createdAt,
    targetUrl: record.targetUrl,
  }
}
