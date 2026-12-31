import * as React from 'react'
import { CircleAlert } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

function FieldMessage({
  error,
  hint,
  describedBy,
}: {
  error?: string
  hint?: string
  describedBy: string
}) {
  if (error) {
    return (
      <p id={describedBy} className="flex items-start gap-1.5 text-sm text-danger">
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>{error}</span>
      </p>
    )
  }

  if (hint) {
    return (
      <p id={describedBy} className="text-sm leading-relaxed text-muted-foreground">
        {hint}
      </p>
    )
  }

  return null
}

function fieldDescribedBy(id: string, error?: string, hint?: string): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

type TextFieldProps = Omit<React.ComponentProps<'input'>, 'id'> & {
  id: string
  label: string
  error?: string
  hint?: string
  labelAction?: React.ReactNode
  endAdornment?: React.ReactNode
  containerClassName?: string
}

export function TextField({
  id,
  label,
  error,
  hint,
  labelAction,
  endAdornment,
  containerClassName,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <div className={cn('flex flex-col gap-2', containerClassName)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction ? <div className="shrink-0">{labelAction}</div> : null}
      </div>
      <div className="relative">
        <Input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, error, hint)}
          className={cn(endAdornment && 'pr-12', className)}
          {...inputProps}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1">{endAdornment}</div>
        ) : null}
      </div>
      <FieldMessage error={error} hint={hint} describedBy={fieldDescribedBy(id, error, hint) ?? ''} />
    </div>
  )
}

type TextareaFieldProps = Omit<React.ComponentProps<'textarea'>, 'id'> & {
  id: string
  label: string
  error?: string
  hint?: string
  containerClassName?: string
}

export function TextareaField({
  id,
  label,
  error,
  hint,
  containerClassName,
  className,
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <div className={cn('flex flex-col gap-2', containerClassName)}>
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        className={className}
        {...textareaProps}
      />
      <FieldMessage error={error} hint={hint} describedBy={fieldDescribedBy(id, error, hint) ?? ''} />
    </div>
  )
}

type SelectFieldProps = Omit<React.ComponentProps<'select'>, 'id'> & {
  id: string
  label: string
  error?: string
  hint?: string
  containerClassName?: string
  children: React.ReactNode
}

export function SelectField({
  id,
  label,
  error,
  hint,
  containerClassName,
  className,
  children,
  ...selectProps
}: SelectFieldProps) {
  return (
    <div className={cn('flex flex-col gap-2', containerClassName)}>
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        className={className}
        {...selectProps}
      >
        {children}
      </Select>
      <FieldMessage error={error} hint={hint} describedBy={fieldDescribedBy(id, error, hint) ?? ''} />
    </div>
  )
}
