'use client'

import * as React from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'

export const DialogClose = DialogPrimitive.Close

// Most dialogs are opened from a plain button instead of Dialog.Trigger, so
// Base UI has no trigger to restore focus to. Capture the element that was
// focused right before opening and hand it to the popup as its final focus.
type FinalFocusResolver = () => HTMLElement | null

const DialogReturnFocusContext = React.createContext<FinalFocusResolver | null>(null)

export function useDialogReturnFocus(open: boolean | undefined): FinalFocusResolver {
  const [wasOpen, setWasOpen] = React.useState(false)
  const [returnTo, setReturnTo] = React.useState<HTMLElement | null>(null)
  const isOpen = Boolean(open)

  // Adjusting state during render lets us read the trigger before the popup
  // mounts and moves focus into itself.
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    if (isOpen && typeof document !== 'undefined') {
      const active = document.activeElement
      setReturnTo(active instanceof HTMLElement && active !== document.body ? active : null)
    }
  }

  return React.useCallback(() => returnTo, [returnTo])
}

export function Dialog({
  open,
  onOpenChange,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const resolveReturnFocus = useDialogReturnFocus(open)

  return (
    <DialogReturnFocusContext.Provider value={resolveReturnFocus}>
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} {...props}>
        {children}
      </DialogPrimitive.Root>
    </DialogReturnFocusContext.Provider>
  )
}

type DialogContentProps = React.ComponentProps<typeof DialogPrimitive.Popup> & {
  // `modal` is a centered sheet that becomes a bottom sheet on phones;
  // `panel` slides in from the right edge, full-height.
  variant?: 'modal' | 'panel'
}

export function DialogContent({
  variant = 'modal',
  className,
  children,
  finalFocus,
  ...props
}: DialogContentProps) {
  const resolveReturnFocus = React.useContext(DialogReturnFocusContext)

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        data-slot="dialog-backdrop"
        className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
      />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          'fixed z-50 flex flex-col overflow-hidden border border-border bg-surface text-foreground shadow-popover outline-hidden transition-[opacity,transform] duration-200',
          variant === 'modal'
            ? 'inset-x-0 bottom-0 max-h-[92svh] rounded-t-card data-[ending-style]:translate-y-4 data-[starting-style]:translate-y-4 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[calc(100svh-3rem)] sm:w-[min(38rem,calc(100vw-3rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-card sm:data-[ending-style]:scale-95 sm:data-[starting-style]:scale-95 sm:data-[ending-style]:translate-y-0 sm:data-[starting-style]:translate-y-0'
            : 'inset-y-0 right-0 w-full max-w-md border-y-0 border-r-0 data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full sm:border-l',
          className,
        )}
        finalFocus={finalFocus ?? resolveReturnFocus ?? undefined}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        'flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6',
        className,
      )}
      {...props}
    />
  )
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-6 font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  )
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm leading-relaxed text-muted-foreground text-pretty', className)}
      {...props}
    />
  )
}

export function DialogBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-body"
      className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6', className)}
      {...props}
    />
  )
}

export function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'flex shrink-0 flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-6',
        className,
      )}
      {...props}
    />
  )
}

export function DialogCloseButton({
  label = 'Tutup',
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close> & { label?: string }) {
  return (
    <DialogPrimitive.Close
      aria-label={label}
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
      {...props}
    >
      <X aria-hidden className="size-4" />
    </DialogPrimitive.Close>
  )
}
