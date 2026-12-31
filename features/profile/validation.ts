import {
  PROFILE_BIO_MAX,
  PROFILE_JOB_TITLE_MAX,
  PROFILE_JOB_TITLE_MIN,
  PROFILE_NAME_MAX,
  PROFILE_NAME_MIN,
} from '@/lib/constants/team'

export type ProfileFormValues = {
  name: string
  jobTitle: string
  bio: string
}

export type ProfileField = 'name' | 'jobTitle' | 'bio'

export type ProfileFieldErrors = Partial<Record<ProfileField, string>>

export function validateProfileForm(values: ProfileFormValues): ProfileFieldErrors {
  const fieldErrors: ProfileFieldErrors = {}
  const name = values.name.trim()
  const jobTitle = values.jobTitle.trim()

  if (!name) fieldErrors.name = 'Nama lengkap wajib diisi.'
  else if (name.length < PROFILE_NAME_MIN) {
    fieldErrors.name = `Nama lengkap minimal ${PROFILE_NAME_MIN} karakter.`
  } else if (name.length > PROFILE_NAME_MAX) {
    fieldErrors.name = `Nama lengkap maksimal ${PROFILE_NAME_MAX} karakter.`
  }

  if (!jobTitle) fieldErrors.jobTitle = 'Jabatan wajib diisi.'
  else if (jobTitle.length < PROFILE_JOB_TITLE_MIN) {
    fieldErrors.jobTitle = `Jabatan minimal ${PROFILE_JOB_TITLE_MIN} karakter.`
  } else if (jobTitle.length > PROFILE_JOB_TITLE_MAX) {
    fieldErrors.jobTitle = `Jabatan maksimal ${PROFILE_JOB_TITLE_MAX} karakter.`
  }

  if (values.bio.trim().length > PROFILE_BIO_MAX) {
    fieldErrors.bio = `Bio maksimal ${PROFILE_BIO_MAX} karakter.`
  }

  return fieldErrors
}

// Server actions receive untrusted payloads, so every field is coerced before
// validation; anything unexpected becomes an empty value and fails validation.
export function normalizeProfileForm(input: unknown): ProfileFormValues {
  const record = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}

  return {
    name: typeof record.name === 'string' ? record.name.slice(0, 500) : '',
    jobTitle: typeof record.jobTitle === 'string' ? record.jobTitle.slice(0, 500) : '',
    bio: typeof record.bio === 'string' ? record.bio.slice(0, 2000) : '',
  }
}
