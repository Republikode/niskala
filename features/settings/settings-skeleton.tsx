import { Skeleton } from '@/components/ui/skeleton'

export function SettingsSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <span className="sr-only">Memuat pengaturan…</span>

      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>

      <Skeleton className="h-[132px] rounded-card" />
      <Skeleton className="h-[420px] rounded-card" />
      <Skeleton className="h-[340px] rounded-card" />
      <Skeleton className="h-[160px] rounded-card" />
    </div>
  )
}
