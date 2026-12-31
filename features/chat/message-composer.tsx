'use client'

import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { MESSAGE_MAX_LENGTH } from '@/lib/constants/chat'

type MessageComposerProps = {
  onSend: (content: string) => void
}

export function MessageComposer({ onSend }: MessageComposerProps) {
  const inputId = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const trimmed = value.trim()
  const tooLong = trimmed.length > MESSAGE_MAX_LENGTH

  function submit() {
    if (!trimmed) {
      textareaRef.current?.focus()
      return
    }
    if (tooLong) {
      setError(`Pesan maksimal ${MESSAGE_MAX_LENGTH} karakter.`)
      return
    }
    onSend(trimmed)
    setValue('')
    setError(null)
    textareaRef.current?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    // Enter may confirm a CJK IME composition; never treat that as "send".
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <label htmlFor={inputId} className="sr-only">
          Tulis pesan
        </label>
        <textarea
          ref={textareaRef}
          id={inputId}
          name="message"
          rows={1}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(null)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Tulis pesan…"
          maxLength={MESSAGE_MAX_LENGTH + 200}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none overflow-y-auto rounded-control border border-border bg-surface px-3 py-2.5 text-base leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-danger aria-invalid:focus-visible:outline-danger md:text-sm"
        />
        <Button type="submit" disabled={!trimmed} className="shrink-0">
          <Send aria-hidden className="size-4" />
          Kirim
        </Button>
      </div>

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs leading-4 text-danger">
          {error}
        </p>
      ) : (
        <p
          id={`${inputId}-hint`}
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs leading-4 text-muted-foreground"
        >
          <span>Enter untuk mengirim, Shift+Enter untuk baris baru.</span>
          {value.length > MESSAGE_MAX_LENGTH ? (
            <span className="font-medium text-danger tabular-nums">
              {value.length}/{MESSAGE_MAX_LENGTH}
            </span>
          ) : null}
        </p>
      )}
    </form>
  )
}
