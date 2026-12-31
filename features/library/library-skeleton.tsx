import { Skeleton } from '@/components/ui/skeleton'

export function LibrarySkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <span className="sr-only">Memuat berkas Pustaka…</span>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Skeleton className="h-11 w-full lg:min-w-64 lg:flex-1" />
        <div className="grid gap-2 sm:grid-cols-2 lg:flex">
          <Skeleton className="h-11 sm:w-full lg:w-44" />
          <Skeleton className="h-11 sm:w-full lg:w-56" />
        </div>
      </div>

      <Skeleton className="h-5 w-32" />

      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="hidden border-b border-border px-5 py-3 lg:flex lg:gap-4">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="ml-auto h-3 w-16" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-16" />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-b border-border px-4 py-4 last:border-b-0 sm:px-5"
          >
            <Skeleton className="size-10 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-56 max-w-[70%]" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="hidden size-8 shrink-0 rounded-full lg:block" />
            <Skeleton className="hidden h-4 w-24 lg:block" />
            <Skeleton className="size-9 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
}
