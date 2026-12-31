import { Activity } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { formatRelativeTime } from '@/lib/format/date'
import type { ActivityItem } from '@/types'

export function RecentActivityCard({ activities }: { activities: ActivityItem[] }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Aktivitas terbaru</CardTitle>
        <p className="w-full text-sm leading-relaxed text-muted-foreground">
          Gerak terakhir tim di proyek yang kamu ikuti.
        </p>
      </CardHeader>

      <CardContent className="flex-1 pt-3">
        {activities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Belum ada aktivitas"
            description="Saat tim mulai memindahkan tugas atau mengunggah berkas, kabarnya akan muncul di sini."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {activities.map((activity) => (
              <li key={activity.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <Avatar name={activity.actor.name} size="sm" className="mt-0.5" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                    <span className="font-medium text-foreground">{activity.actor.name}</span>{' '}
                    {activity.message}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs leading-4 text-muted-foreground">
                    <time dateTime={activity.createdAt}>
                      {formatRelativeTime(activity.createdAt)}
                    </time>
                    {activity.context ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{activity.context}</span>
                      </>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
