'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

import { TextField } from '@/components/ui/form-field'

type PasswordFieldProps = Omit<
  React.ComponentProps<typeof TextField>,
  'type' | 'endAdornment'
>

export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          aria-pressed={visible}
          disabled={props.disabled}
          className="grid size-11 place-items-center rounded-control text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {visible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        </button>
      }
    />
  )
}
