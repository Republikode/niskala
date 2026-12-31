import { Skeleton } from '@/components/ui/skeleton'

export function ProfileSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <span className="sr-only">Memuat profil…</span>

      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>

      <Skeleton className="h-[124px] rounded-card" />

      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-5 w-72 max-w-full" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-[74px]" />
          <Skeleton className="h-[74px]" />
        </div>
        <Skeleton className="h-[74px]" />
        <Skeleton className="h-[108px]" />
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Skeleton className="h-11 w-40" />
          <Skeleton className="h-11 w-32" />
        </div>
      </div>
    </div>
  )
}
