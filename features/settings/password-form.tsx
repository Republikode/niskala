'use client'

import { useCallback, useRef, useState, useTransition, type FormEvent } from 'react'
import { KeyRound } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormAlert } from '@/components/ui/form-alert'
import { Notice } from '@/components/ui/notice'
import { PasswordField } from '@/components/ui/password-field'
import { getApiMode } from '@/lib/api/config'
import { PASSWORD_HINT } from '@/lib/validation/password'

import { changePasswordAction, type ChangePasswordActionState } from './actions'
import { validatePasswordForm, type PasswordFieldErrors, type PasswordFormValues } from './validation'

type NoticeState = { variant: 'success'; message: string }

const EMPTY_VALUES: PasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

const SAVE_FALLBACK = 'Kata sandi belum bisa diperbarui. Coba lagi beberapa saat lagi.'

export function PasswordForm({ enabled }: { enabled: boolean }) {
  const [values, setValues] = useState<PasswordFormValues>(EMPTY_VALUES)
  const [fieldErrors, setFieldErrors] = useState<PasswordFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [pending, startTransition] = useTransition()
  const currentRef = useRef<HTMLInputElement>(null)
  const newRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  const dismissNotice = useCallback(() => setNotice(null), [])

  function updateField(key: keyof PasswordFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
    if (formError) setFormError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validatePasswordForm(values)
    setFieldErrors(errors)
    setFormError(null)
    setNotice(null)

    if (Object.keys(errors).length > 0) {
      if (errors.currentPassword) currentRef.current?.focus()
      else if (errors.newPassword) newRef.current?.focus()
      else confirmRef.current?.focus()
      return
    }

    startTransition(async () => {
      let result: ChangePasswordActionState
      try {
        result = await changePasswordAction(values)
      } catch {
        result = { ok: false, message: SAVE_FALLBACK }
      }

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.message ?? SAVE_FALLBACK)
        return
      }

      setValues(EMPTY_VALUES)
      setFieldErrors({})
      setNotice({
        variant: 'success',
        message: 'Kata sandi berhasil diperbarui. Gunakan kata sandi baru saat masuk berikutnya.',
      })
    })
  }

  if (!enabled) {
    return (
      <Alert variant="info" title="Perubahan kata sandi belum tersedia">
        Endpoint keamanan akun belum terhubung di mode {getApiMode()}. Hubungi admin workspace
        untuk mengatur ulang kata sandi.
      </Alert>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {notice ? (
        <Notice variant={notice.variant} onDismiss={dismissNotice} autoHideMs={6000}>
          {notice.message}
        </Notice>
      ) : null}

      <FormAlert message={formError} />

      <PasswordField
        ref={currentRef}
        id="password-current"
        name="currentPassword"
        label="Kata sandi saat ini"
        autoComplete="current-password"
        placeholder="Masukkan kata sandi saat ini"
        value={values.currentPassword}
        onChange={(event) => updateField('currentPassword', event.target.value)}
        error={fieldErrors.currentPassword}
        disabled={pending}
        containerClassName="sm:max-w-md"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordField
          ref={newRef}
          id="password-new"
          name="newPassword"
          label="Kata sandi baru"
          autoComplete="new-password"
          placeholder="Buat kata sandi baru"
          hint={fieldErrors.newPassword ? undefined : PASSWORD_HINT}
          value={values.newPassword}
          onChange={(event) => updateField('newPassword', event.target.value)}
          error={fieldErrors.newPassword}
          disabled={pending}
        />
        <PasswordField
          ref={confirmRef}
          id="password-confirm"
          name="confirmPassword"
          label="Ulangi kata sandi baru"
          autoComplete="new-password"
          placeholder="Ketik ulang kata sandi baru"
          value={values.confirmPassword}
          onChange={(event) => updateField('confirmPassword', event.target.value)}
          error={fieldErrors.confirmPassword}
          disabled={pending}
        />
      </div>

      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">
          {pending ? (
            'Memperbarui…'
          ) : (
            <>
              <KeyRound aria-hidden className="size-4" />
              Perbarui kata sandi
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
