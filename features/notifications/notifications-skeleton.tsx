import { Skeleton } from '@/components/ui/skeleton'

export function NotificationsSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <span className="sr-only">Memuat warta…</span>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-56" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
        <Skeleton className="h-5 w-28" />
      </div>

      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-start gap-3.5 border-b border-border px-4 py-4 last:border-b-0 sm:px-5"
          >
            <Skeleton className="size-10 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-52 max-w-[60%]" />
              <Skeleton className="h-4 w-full max-w-lg" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="hidden h-9 w-28 shrink-0 sm:block" />
          </div>
        ))}
      </div>
    </div>
  )
}
