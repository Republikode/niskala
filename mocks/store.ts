import type { ActivityType } from '@/types'

import { createMockActivities, type ActivityRecord } from './fixtures/activities'
import { createMockChat, type ConversationRecord, type MessageRecord } from './fixtures/conversations'
import { createMockFiles, type FileRecord } from './fixtures/files'
import { createMockNotifications, type NotificationRecord } from './fixtures/notifications'
import { createMockProjects, type ProjectRecord } from './fixtures/projects'
import { createMockTasks, type TaskRecord } from './fixtures/tasks'
import { resetMockUsers } from './fixtures/users'
import { nextMockId } from './ids'

export type MockStore = {
  projects: ProjectRecord[]
  tasks: TaskRecord[]
  activities: ActivityRecord[]
  conversations: ConversationRecord[]
  messages: MessageRecord[]
  files: FileRecord[]
  notifications: NotificationRecord[]
  // Keys of mock messages that already failed once; their retry succeeds.
  failedSends: string[]
}

export type NewActivity = {
  type: ActivityType
  actorId: string
  message: string
  context: string | null
  projectId: string | null
}

// In-memory only: server and browser keep separate copies and a reload resets
// them. Keeping one store lets future mutations stay consistent across modules.
// Bump the version whenever the store shape changes so a long-lived dev server
// re-seeds its global store after hot reload instead of reading stale fields.
const STORE_VERSION = 4

const globalForMock = globalThis as typeof globalThis & {
  __niskalaMockStore?: MockStore
  __niskalaMockStoreVersion?: number
}

function createInitialStore(): MockStore {
  const chat = createMockChat()
  return {
    projects: createMockProjects().map((project) => ({
      ...project,
      memberIds: [...project.memberIds],
    })),
    tasks: createMockTasks(),
    activities: createMockActivities(),
    conversations: chat.conversations.map((conversation) => ({
      ...conversation,
      participantIds: [...conversation.participantIds],
    })),
    messages: chat.messages,
    files: createMockFiles(),
    notifications: createMockNotifications(),
    failedSends: [],
  }
}

export function getMockStore(): MockStore {
  if (
    !globalForMock.__niskalaMockStore ||
    globalForMock.__niskalaMockStoreVersion !== STORE_VERSION
  ) {
    globalForMock.__niskalaMockStore = createInitialStore()
    globalForMock.__niskalaMockStoreVersion = STORE_VERSION
    resetMockUsers()
  }
  return globalForMock.__niskalaMockStore
}

export function resetMockStore(): void {
  globalForMock.__niskalaMockStore = createInitialStore()
  globalForMock.__niskalaMockStoreVersion = STORE_VERSION
  resetMockUsers()
}

// Appends an activity entry so mutations show up on the dashboard feed and
// project detail timelines.
export function recordMockActivity(input: NewActivity): ActivityRecord {
  const store = getMockStore()
  const activity: ActivityRecord = {
    id: nextMockId('a', store.activities),
    ...input,
    createdAt: new Date().toISOString(),
  }
  store.activities.push(activity)
  return activity
}
