'use client'

import { useRef, useState, useTransition, type FormEvent } from 'react'

import { FormAlert } from '@/components/ui/form-alert'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/form-field'
import { PasswordField } from '@/components/ui/password-field'
import { registerAction } from '@/features/auth/actions'
import { PROFILE_NAME_MAX, PROFILE_NAME_MIN } from '@/lib/constants/team'
import { PASSWORD_HINT, getPasswordError } from '@/lib/validation/password'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

function validate(name: string, email: string, password: string, confirmPassword: string): FieldErrors {
  const errors: FieldErrors = {}
  const trimmedName = name.trim()
  const trimmedEmail = email.trim()

  if (!trimmedName) errors.name = 'Nama lengkap wajib diisi.'
  else if (trimmedName.length < PROFILE_NAME_MIN) {
    errors.name = `Nama lengkap minimal ${PROFILE_NAME_MIN} karakter.`
  } else if (trimmedName.length > PROFILE_NAME_MAX) {
    errors.name = `Nama lengkap maksimal ${PROFILE_NAME_MAX} karakter.`
  }

  if (!trimmedEmail) errors.email = 'Email wajib diisi.'
  else if (!EMAIL_PATTERN.test(trimmedEmail)) errors.email = 'Format email tidak valid.'

  const passwordError = getPasswordError(password)
  if (passwordError) errors.password = passwordError

  if (!confirmPassword) errors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.'
  else if (confirmPassword !== password) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.'
  }

  return errors
}

export function RegisterForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validate(name, email, password, confirmPassword)
    setFieldErrors(errors)
    setFormError(null)

    if (Object.keys(errors).length > 0) {
      if (errors.name) nameRef.current?.focus()
      else if (errors.email) emailRef.current?.focus()
      else if (errors.password) passwordRef.current?.focus()
      else confirmRef.current?.focus()
      return
    }

    startTransition(async () => {
      const result = await registerAction({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
      })
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.message ?? 'Tidak dapat membuat akun. Coba lagi.')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <FormAlert message={formError} />

      <TextField
        ref={nameRef}
        id="register-name"
        name="name"
        label="Nama lengkap"
        autoComplete="name"
        placeholder="Misalnya Dewi Lestari"
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }))
        }}
        error={fieldErrors.name}
        disabled={pending}
        autoFocus
      />

      <TextField
        ref={emailRef}
        id="register-email"
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="nama@perusahaan.id"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
        }}
        error={fieldErrors.email}
        disabled={pending}
      />

      <PasswordField
        ref={passwordRef}
        id="register-password"
        name="password"
        label="Kata sandi"
        autoComplete="new-password"
        placeholder="Buat kata sandi"
        hint={fieldErrors.password ? undefined : PASSWORD_HINT}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value)
          if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
        }}
        error={fieldErrors.password}
        disabled={pending}
      />

      <PasswordField
        ref={confirmRef}
        id="register-confirm"
        name="confirmPassword"
        label="Ulangi kata sandi"
        autoComplete="new-password"
        placeholder="Ketik ulang kata sandi"
        value={confirmPassword}
        onChange={(event) => {
          setConfirmPassword(event.target.value)
          if (fieldErrors.confirmPassword) {
            setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }))
          }
        }}
        error={fieldErrors.confirmPassword}
        disabled={pending}
      />

      <Button type="submit" size="lg" className="mt-1 w-full" loading={pending}>
        {pending ? 'Membuat akun…' : 'Daftar'}
      </Button>
    </form>
  )
}
