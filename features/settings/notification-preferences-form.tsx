'use client'

import { useCallback, useState, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Save } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Notice } from '@/components/ui/notice'
import { useSyncedState } from '@/hooks/use-synced-state'
import { NOTIFICATION_PREFERENCE_OPTIONS } from '@/lib/constants/settings'
import type { NotificationPreferences } from '@/types'

import { updateNotificationPreferencesAction, type UpdatePreferencesActionState } from './actions'

type NoticeState = { variant: 'success'; message: string }

const SAVE_FALLBACK = 'Preferensi notifikasi belum bisa disimpan. Coba lagi beberapa saat lagi.'

function isDirty(values: NotificationPreferences, saved: NotificationPreferences): boolean {
  return NOTIFICATION_PREFERENCE_OPTIONS.some((option) => values[option.key] !== saved[option.key])
}

export function NotificationPreferencesForm({
  preferences,
}: {
  preferences: NotificationPreferences
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [saved, setSaved] = useSyncedState(preferences)
  const [values, setValues] = useSyncedState(preferences)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const dirty = isDirty(values, saved)
  const dismissNotice = useCallback(() => setNotice(null), [])
  const dismissError = useCallback(() => setActionError(null), [])

  function toggle(key: keyof NotificationPreferences) {
    setValues((prev) => ({ ...prev, [key]: !prev[key] }))
    if (actionError) setActionError(null)
    if (notice) setNotice(null)
  }

  function reset() {
    setValues(saved)
    setActionError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !dirty) return

    setActionError(null)
    setNotice(null)

    startTransition(async () => {
      let result: UpdatePreferencesActionState
      try {
        result = await updateNotificationPreferencesAction(values)
      } catch {
        result = { ok: false as const, message: SAVE_FALLBACK }
      }

      if (!result.ok) {
        setActionError(result.message ?? SAVE_FALLBACK)
        return
      }

      setSaved(result.settings.notificationPreferences)
      setValues(result.settings.notificationPreferences)
      setNotice({ variant: 'success', message: 'Preferensi notifikasi sudah tersimpan.' })
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {notice ? (
        <Notice variant={notice.variant} onDismiss={dismissNotice} autoHideMs={5000}>
          {notice.message}
        </Notice>
      ) : null}

      {actionError ? (
        <Notice variant="error" title="Perubahan belum tersimpan" onDismiss={dismissError}>
          {actionError}
        </Notice>
      ) : null}

      <ul className="flex flex-col divide-y divide-border border-y border-border">
        {NOTIFICATION_PREFERENCE_OPTIONS.map((option) => (
          <li key={option.key}>
            <label
              htmlFor={`pref-${option.key}`}
              className="flex cursor-pointer items-start gap-3 py-4"
            >
              <Checkbox
                id={`pref-${option.key}`}
                name={option.key}
                checked={values[option.key]}
                onChange={() => toggle(option.key)}
                disabled={pending}
                className="mt-0.5"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm leading-5 font-medium text-foreground">
                  {option.label}
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          onClick={reset}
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
              Simpan preferensi
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
