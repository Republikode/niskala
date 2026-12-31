'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { userService } from '@/services/users'
import type { UserProfile } from '@/types'

import {
  normalizeProfileForm,
  validateProfileForm,
  type ProfileField,
} from './validation'

export type ProfileActionState =
  | { ok: true; profile: UserProfile }
  | ActionFailure<ProfileField>

function revalidateProfileViews(userId: string) {
  // The topbar shows the signed-in user's name and role, so refresh the shell too.
  revalidatePath('/', 'layout')
  revalidatePath('/profile')
  revalidatePath('/team')
  revalidatePath(`/team/${userId}`)
}

export async function updateProfileAction(input: unknown): Promise<ProfileActionState> {
  const values = normalizeProfileForm(input)
  const fieldErrors = validateProfileForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  try {
    const profile = await userService.updateMe({
      name: values.name.trim(),
      jobTitle: values.jobTitle.trim(),
      bio: values.bio.trim() || null,
    })
    revalidateProfileViews(profile.id)
    return { ok: true, profile }
  } catch (error) {
    return toActionFailure(error, 'Profil belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}
