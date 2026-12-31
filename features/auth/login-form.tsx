'use client'

import { useRef, useState, useTransition, type FormEvent } from 'react'
import { Eye, EyeOff, UserRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { FormAlert } from '@/components/ui/form-alert'
import { TextField } from '@/components/ui/form-field'
import { loginAction } from '@/features/auth/actions'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Fictional demo account shown for the prototype.
const DEMO_EMAIL = 'demo@niskala.test'
const DEMO_PASSWORD = 'password123'

type FieldErrors = {
  email?: string
  password?: string
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}

  if (!email.trim()) errors.email = 'Email wajib diisi.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Format email tidak valid.'

  if (!password) errors.password = 'Kata sandi wajib diisi.'

  return errors
}

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const errors = validate(email, password)
    setFieldErrors(errors)
    setFormError(null)

    if (errors.email || errors.password) {
      if (errors.email) emailRef.current?.focus()
      else passwordRef.current?.focus()
      return
    }

    startTransition(async () => {
      const result = await loginAction({ email: email.trim(), password, next })
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.message ?? 'Tidak dapat masuk. Coba lagi.')
      }
    })
  }

  function fillDemoAccount() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setFieldErrors({})
    setFormError(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <FormAlert message={formError} />

        <TextField
          ref={emailRef}
          id="login-email"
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
          autoFocus
        />

        <TextField
          ref={passwordRef}
          id="login-password"
          name="password"
          label="Kata sandi"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Masukkan kata sandi"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
          }}
          error={fieldErrors.password}
          disabled={pending}
          endAdornment={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              aria-pressed={showPassword}
              className="grid size-11 place-items-center rounded-control text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {showPassword ? (
                <EyeOff aria-hidden className="size-4" />
              ) : (
                <Eye aria-hidden className="size-4" />
              )}
            </button>
          }
        />

        <Button type="submit" size="lg" className="mt-1 w-full" loading={pending}>
          {pending ? 'Memeriksa…' : 'Masuk'}
        </Button>
      </form>

      <div className="flex flex-col gap-3 rounded-card border border-dashed border-border bg-background p-4">
        <div className="flex items-center gap-2">
          <UserRound aria-hidden className="size-4 text-muted-foreground" />
          <p className="text-sm leading-5 font-medium text-foreground">Akun demo</p>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Prototipe ini memakai akun tiruan. Isi otomatis untuk mencoba alur masuk.
        </p>
        {/* <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium break-all text-foreground">{DEMO_EMAIL}</dd>
          <dt className="text-muted-foreground">Kata sandi</dt>
          <dd className="font-medium text-foreground">{DEMO_PASSWORD}</dd>
        </dl> */}
        {/* akun demo sementara */}
        <Button
          variant="outline"
          className="self-start"
          onClick={fillDemoAccount}
          disabled={pending}
        >
          Isi otomatis
        </Button>
      </div>
    </div>
  )
}
