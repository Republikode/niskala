import Link from 'next/link'
import { ChevronRight, Mail } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { UserSummary } from '@/types'

// The whole card is one link: focus-visible styles land on the card outline.
export function TeamMemberCard({
  member,
  isCurrentUser,
}: {
  member: UserSummary
  isCurrentUser: boolean
}) {
  return (
    <li className="h-full">
      <Card className="group relative h-full transition-colors hover:border-foreground/25 focus-within:border-foreground/25">
        <Link
          href={`/team/${member.id}`}
          className="flex h-full flex-col gap-4 rounded-card p-5 after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
        >
          <div className="flex items-start gap-3">
            <Avatar name={member.name} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base leading-6 font-semibold tracking-tight text-foreground">
                  {member.name}
                </h2>
                {isCurrentUser ? <Badge variant="primary">Kamu</Badge> : null}
              </div>
              <p className="truncate text-sm leading-5 text-muted-foreground">
                {member.jobTitle || 'Anggota tim'}
              </p>
            </div>
            <ChevronRight
              aria-hidden
              className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            />
          </div>

          <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
            {member.email ? (
              <p className="flex min-w-0 items-center gap-1.5 text-sm leading-5 text-muted-foreground">
                <Mail aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{member.email}</span>
              </p>
            ) : null}
            <div>
              <Badge variant="outline">{member.role ?? 'Anggota'}</Badge>
            </div>
          </div>
        </Link>
      </Card>
    </li>
  )
}
