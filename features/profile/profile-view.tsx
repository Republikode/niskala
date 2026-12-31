'use client'

import { useCallback, useMemo, useRef, useState, useTransition, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Save, Settings, UserRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TextareaField, TextField } from '@/components/ui/form-field'
import { Notice } from '@/components/ui/notice'
import { useSyncedState } from '@/hooks/use-synced-state'
import { PROFILE_BIO_MAX, PROFILE_JOB_TITLE_MAX, PROFILE_NAME_MAX } from '@/lib/constants/team'
import { formatShortDate } from '@/lib/format/date'
import type { UserProfile } from '@/types'

import { updateProfileAction, type ProfileActionState } from './actions'
import { validateProfileForm, type ProfileFieldErrors, type ProfileFormValues } from './validation'

type NoticeState = { variant: 'success'; message: string }

const SAVE_FALLBACK = 'Profil belum bisa disimpan. Coba lagi beberapa saat lagi.'

export function ProfileView({ profile }: { profile: UserProfile }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const initialValues = useMemo<ProfileFormValues>(
    () => ({ name: profile.name, jobTitle: profile.jobTitle, bio: profile.bio ?? '' }),
    [profile],
  )
  const [values, setValues] = useSyncedState<ProfileFormValues>(initialValues)
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const jobTitleRef = useRef<HTMLInputElement>(null)
  const bioRef = useRef<HTMLTextAreaElement>(null)

  const dirty =
    values.name.trim() !== profile.name ||
    values.jobTitle.trim() !== profile.jobTitle ||
    values.bio.trim() !== (profile.bio ?? '')

  const dismissNotice = useCallback(() => setNotice(null), [])

  function updateField<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
    if (formError) setFormError(null)
  }

  function resetForm() {
    setValues(initialValues)
    setFieldErrors({})
    setFormError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validateProfileForm(values)
    setFieldErrors(errors)
    setFormError(null)

    if (Object.keys(errors).length > 0) {
      if (errors.name) nameRef.current?.focus()
      else if (errors.jobTitle) jobTitleRef.current?.focus()
      else bioRef.current?.focus()
      return
    }

    startTransition(async () => {
      let result: ProfileActionState
      try {
        result = await updateProfileAction(values)
      } catch {
        result = { ok: false as const, message: SAVE_FALLBACK }
      }

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.message ?? SAVE_FALLBACK)
        return
      }

      setValues({
        name: result.profile.name,
        jobTitle: result.profile.jobTitle,
        bio: result.profile.bio ?? '',
      })
      setFieldErrors({})
      setNotice({ variant: 'success', message: 'Perubahan profil sudah tersimpan.' })
      router.refresh()
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Profil saya
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Kelola informasi yang ditampilkan di direktori tim dan percakapan.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-4">
            <Avatar name={profile.name} size="lg" className="size-16 text-lg" />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg leading-7 font-semibold tracking-tight text-foreground">
                  {profile.name}
                </p>
                <Badge variant="primary">{profile.role}</Badge>
              </div>
              <p className="text-sm leading-5 text-muted-foreground">
                {profile.jobTitle} · {profile.email}
              </p>
              <p className="text-xs leading-4 text-muted-foreground">
                Bergabung {formatShortDate(profile.joinedAt)}
              </p>
            </div>
          </div>

          <Link
            href={`/team/${profile.id}`}
            className={`${buttonVariants({ variant: 'outline', size: 'sm' })} self-start sm:self-auto`}
          >
            Lihat profil tim
            <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Informasi pribadi</CardTitle>
            <CardDescription>
              Nama dan jabatan tampil di direktori tim, pemilik proyek, dan penugasan.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {notice ? (
              <Notice variant={notice.variant} onDismiss={dismissNotice} autoHideMs={5000}>
                {notice.message}
              </Notice>
            ) : null}

            {formError ? <Notice variant="error">{formError}</Notice> : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                ref={nameRef}
                id="profile-name"
                name="name"
                label="Nama lengkap"
                autoComplete="name"
                value={values.name}
                onChange={(event) => updateField('name', event.target.value)}
                error={fieldErrors.name}
                disabled={pending}
                maxLength={PROFILE_NAME_MAX}
              />
              <TextField
                ref={jobTitleRef}
                id="profile-job-title"
                name="jobTitle"
                label="Jabatan"
                autoComplete="organization-title"
                placeholder="Misalnya Product Designer"
                value={values.jobTitle}
                onChange={(event) => updateField('jobTitle', event.target.value)}
                error={fieldErrors.jobTitle}
                disabled={pending}
                maxLength={PROFILE_JOB_TITLE_MAX}
              />
            </div>

            <TextField
              id="profile-email"
              name="email"
              label="Email"
              type="email"
              value={profile.email}
              readOnly
              disabled
              hint="Email terhubung ke akun workspace dan belum bisa diubah dari halaman ini."
            />

            <TextareaField
              ref={bioRef}
              id="profile-bio"
              name="bio"
              label="Bio singkat"
              placeholder="Ceritakan peranmu di tim dalam satu atau dua kalimat."
              value={values.bio}
              onChange={(event) => updateField('bio', event.target.value)}
              error={fieldErrors.bio}
              hint={`Maksimal ${PROFILE_BIO_MAX} karakter. Kosongkan untuk menghapus bio.`}
              disabled={pending}
              rows={3}
              maxLength={PROFILE_BIO_MAX}
            />

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={resetForm}
                disabled={!dirty || pending}
                className="sm:w-auto"
              >
                Batalkan perubahan
              </Button>
              <Button type="submit" loading={pending} disabled={!dirty || pending}>
                {pending ? (
                  'Menyimpan…'
                ) : (
                  <>
                    <Save aria-hidden className="size-4" />
                    Simpan profil
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 rounded-card border border-dashed border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-muted-foreground">
            <UserRound aria-hidden className="size-5" />
          </span>
          <div className="flex flex-col">
            <p className="text-sm leading-5 font-medium text-foreground">Pengaturan akun lain</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Ubah preferensi notifikasi, kata sandi, atau keluar dari akun.
            </p>
          </div>
        </div>
        <Link
          href="/settings"
          className={`${buttonVariants({ variant: 'outline', size: 'sm' })} self-start sm:self-auto`}
        >
          <Settings aria-hidden className="size-4" />
          Buka Settings
        </Link>
      </div>
    </div>
  )
}
