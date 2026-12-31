import { Skeleton } from '@/components/ui/skeleton'

export function ConversationSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex h-[calc(100svh-10rem)] min-h-[28rem] w-full max-w-6xl flex-col gap-4 sm:h-[calc(100svh-7rem)] lg:flex-row"
    >
      <span className="sr-only">Memuat percakapan…</span>

      <aside className="hidden min-h-0 w-72 shrink-0 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card lg:flex xl:w-80">
        <div className="flex h-14 shrink-0 items-center border-b border-border px-3">
          <Skeleton className="h-5 w-36" />
        </div>
        <div className="flex-1 overflow-hidden">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 border-b border-border px-3.5 py-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-full max-w-44" />
              </div>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-3 sm:px-5">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-40 max-w-[60%]" />
            <Skeleton className="h-3 w-28 max-w-[45%]" />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-hidden bg-background/60 px-3 py-4 sm:px-5">
          <div className="flex items-end gap-2.5">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <Skeleton className="h-16 w-3/5 rounded-card rounded-bl-sm" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-12 w-1/2 rounded-card rounded-br-sm" />
          </div>
          <div className="flex items-end gap-2.5">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <Skeleton className="h-20 w-2/3 rounded-card rounded-bl-sm" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-14 w-2/5 rounded-card rounded-br-sm" />
          </div>
        </div>

        <div className="flex shrink-0 items-end gap-2 border-t border-border px-3 py-3 sm:px-5">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-24" />
        </div>
      </section>
    </div>
  )
}
