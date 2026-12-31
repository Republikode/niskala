import type { LucideIcon } from 'lucide-react'

import { EmptyState } from '@/components/ui/empty-state'

type ModulePlaceholderProps = {
  title: string
  description: string
  icon: LucideIcon
}

// Route shell for destinations that are not built yet, so navigation never
// dead-ends on a 404 while their modules are still out of scope.
export function ModulePlaceholder({ title, description, icon }: ModulePlaceholderProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">{description}</p>
      </header>

      <EmptyState
        icon={icon}
        title="Modul ini belum dibangun"
        description="Halaman ini baru berupa kerangka navigasi. Isinya akan dikerjakan pada tahap berikutnya."
        className="py-16"
      />
    </div>
  )
}
