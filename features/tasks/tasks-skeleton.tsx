import { Skeleton } from '@/components/ui/skeleton'

export function TasksSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <span className="sr-only">Memuat papan tugas…</span>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32" />
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <Skeleton className="h-11 w-full xl:min-w-64 xl:flex-1" />
        <div className="grid gap-2 sm:grid-cols-3 xl:flex">
          <Skeleton className="h-11 sm:w-full xl:w-40" />
          <Skeleton className="h-11 sm:w-full xl:w-48" />
          <Skeleton className="h-11 sm:w-full xl:w-56" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 md:items-start">
        {[2, 3, 2].map((cardCount, columnIndex) => (
          <div
            key={columnIndex}
            className="flex flex-col gap-3 rounded-card border border-border bg-muted/60 p-2.5"
          >
            <div className="flex items-center justify-between px-1.5 pt-1">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="size-8" />
            </div>
            {Array.from({ length: cardCount }, (_, cardIndex) => (
              <Skeleton key={cardIndex} className="h-[132px] rounded-control" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
