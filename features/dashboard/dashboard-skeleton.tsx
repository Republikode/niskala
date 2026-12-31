import { Skeleton } from '@/components/ui/skeleton'

export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <span className="sr-only">Memuat ringkasan dashboard…</span>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-72 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-20" />
        <Skeleton className="h-11 w-24" />
        <Skeleton className="h-11 w-20" />
        <Skeleton className="h-11 w-16" />
      </div>

      <Skeleton className="h-[380px] rounded-card" />

      <div className="grid gap-5 md:grid-cols-3 md:gap-8">
        <Skeleton className="h-[104px]" />
        <Skeleton className="h-[104px]" />
        <Skeleton className="h-[104px]" />
      </div>

      <Skeleton className="h-[320px] rounded-card" />
    </div>
  )
}
