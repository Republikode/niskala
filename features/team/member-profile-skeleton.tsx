import { Skeleton } from '@/components/ui/skeleton'

export function MemberProfileSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <span className="sr-only">Memuat profil anggota…</span>

      <Skeleton className="h-9 w-36" />

      <Skeleton className="h-[220px] rounded-card" />

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-[76px] rounded-card" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[280px] rounded-card" />
        <Skeleton className="h-[280px] rounded-card" />
      </div>
    </div>
  )
}
