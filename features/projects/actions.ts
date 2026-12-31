'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { projectService } from '@/services/projects'
import type { Project } from '@/types'

import {
  normalizeProjectForm,
  toProjectInput,
  validateProjectForm,
  type ProjectField,
} from './validation'

export type ProjectActionState = { ok: true; project: Project } | ActionFailure<ProjectField>

function revalidateProjectViews(projectId?: string) {
  revalidatePath('/projects')
  revalidatePath('/dashboard')
  revalidatePath('/tasks')
  if (projectId) revalidatePath(`/projects/${projectId}`)
}

export async function createProjectAction(input: unknown): Promise<ProjectActionState> {
  const values = normalizeProjectForm(input)
  const fieldErrors = validateProjectForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  try {
    const project = await projectService.create(toProjectInput(values))
    revalidateProjectViews(project.id)
    return { ok: true, project }
  } catch (error) {
    return toActionFailure(error, 'Proyek belum bisa dibuat. Coba lagi beberapa saat lagi.')
  }
}

export async function updateProjectAction(
  id: unknown,
  input: unknown,
): Promise<ProjectActionState> {
  if (typeof id !== 'string' || !id.trim()) {
    return { ok: false, message: 'Proyek tidak ditemukan.' }
  }

  const values = normalizeProjectForm(input)
  const fieldErrors = validateProjectForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  try {
    const project = await projectService.update(id, toProjectInput(values))
    revalidateProjectViews(project.id)
    return { ok: true, project }
  } catch (error) {
    return toActionFailure(error, 'Perubahan proyek belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}

export async function archiveProjectAction(id: unknown): Promise<{ ok: true } | ActionFailure> {
  if (typeof id !== 'string' || !id.trim()) {
    return { ok: false, message: 'Proyek tidak ditemukan.' }
  }

  try {
    await projectService.archive(id)
    revalidateProjectViews(id)
    return { ok: true }
  } catch (error) {
    return toActionFailure(error, 'Proyek belum bisa diarsipkan. Coba lagi beberapa saat lagi.')
  }
}
