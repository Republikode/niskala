import { Skeleton } from '@/components/ui/skeleton'

export function ProjectDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <span className="sr-only">Memuat detail proyek…</span>

      <Skeleton className="h-9 w-32" />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-5 w-40 rounded-full" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-11 w-28" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Skeleton className="h-[232px] rounded-card" />
          <Skeleton className="h-[420px] rounded-card" />
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-[340px] rounded-card" />
          <Skeleton className="h-[300px] rounded-card" />
        </div>
      </div>
    </div>
  )
}
