import assert from 'node:assert/strict'

import type { Task, TaskStatus } from '@/types'

import { moveTaskInTasks } from './order'

function task(id: string, status: TaskStatus, position: number): Task {
  return { id, title: id, status, priority: 'medium', position }
}

function ids(tasks: Task[]): string[] {
  return tasks.map((item) => item.id)
}

const base: Task[] = [
  task('t1', 'todo', 0),
  task('t2', 'todo', 1),
  task('t3', 'in_progress', 0),
  task('t4', 'done', 0),
]

// Reorder within a column, both directions.
assert.deepEqual(ids(moveTaskInTasks(base, 't1', 'todo', 1)), ['t2', 't1', 't3', 't4'])
assert.deepEqual(ids(moveTaskInTasks(base, 't2', 'todo', 0)), ['t2', 't1', 't3', 't4'])

// Move across columns at an explicit index and append at the end.
const moved = moveTaskInTasks(base, 't1', 'in_progress', 0, { completedAt: null })
assert.deepEqual(ids(moved), ['t2', 't1', 't3', 't4'])
assert.equal(moved.find((item) => item.id === 't1')?.status, 'in_progress')
assert.deepEqual(ids(moveTaskInTasks(base, 't1', 'done', 99)), ['t2', 't3', 't4', 't1'])

// Other tasks keep their relative order.
assert.deepEqual(ids(moveTaskInTasks(base, 't3', 'todo', 1)), ['t1', 't3', 't2', 't4'])

console.log('task order checks passed')
