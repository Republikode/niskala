import { Skeleton } from '@/components/ui/skeleton'

export function ChatSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <span className="sr-only">Memuat daftar percakapan…</span>

      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Skeleton className="h-11 w-full lg:max-w-md" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-16 rounded-full" />
        </div>
      </div>

      <Skeleton className="h-5 w-52" />

      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-3.5 border-b border-border px-4 py-4 last:border-b-0 sm:px-5"
          >
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-40 max-w-[55%]" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-full max-w-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
