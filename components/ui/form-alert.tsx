'use client'

import { useEffect, useRef } from 'react'

import { Alert } from '@/components/ui/alert'

type FormAlertProps = {
  message: string | null
  className?: string
}

// A submit button disables itself while pending, which drops keyboard focus to the
// body. Focus the form-level error instead so the user lands on the explanation.
export function FormAlert({ message, className }: FormAlertProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (message) ref.current?.focus()
  }, [message])

  if (!message) return null

  return (
    <Alert ref={ref} tabIndex={-1} variant="error" className={className}>
      {message}
    </Alert>
  )
}
