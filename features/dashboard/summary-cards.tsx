import { cn } from '@/lib/utils'
import type { DashboardSummary } from '@/types'

type SummaryCardProps = {
  label: string
  value: number
  caption: string
  highlight?: boolean
}

function SummaryCard({ label, value, caption, highlight = false }: SummaryCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 border-t-2 pt-3',
        highlight ? 'border-primary' : 'border-border',
      )}
    >
      <h2 className="text-sm leading-5 font-medium text-muted-foreground">{label}</h2>
      <p
        className={cn(
          'text-3xl leading-none font-semibold tracking-tight tabular-nums',
          highlight ? 'text-primary-hover' : 'text-foreground',
        )}
      >
        {value}
      </p>
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{caption}</p>
    </div>
  )
}

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  return (
    <section aria-label="Ringkasan pekerjaan" className="grid gap-5 md:grid-cols-3 md:gap-8">
      <SummaryCard
        label="Proyek Aktif"
        value={summary.activeProjects}
        caption={
          summary.totalProjects === 0
            ? 'Belum ada proyek di workspace ini.'
            : `Dari ${summary.totalProjects} proyek di workspace.`
        }
      />
      <SummaryCard
        label="Tugas Terbuka"
        value={summary.openTasks}
        caption={
          summary.completedTasksThisWeek === 0
            ? 'Belum ada tugas yang selesai minggu ini.'
            : `${summary.completedTasksThisWeek} tugas selesai dalam 7 hari terakhir.`
        }
      />
      <SummaryCard
        label="Perlu Perhatian"
        value={summary.urgentTaskCount}
        highlight={summary.urgentTaskCount > 0}
        caption={
          summary.urgentTaskCount === 0
            ? 'Tidak ada tugas yang mendesak.'
            : 'Terlambat atau jatuh tempo dalam 48 jam.'
        }
      />
    </section>
  )
}
