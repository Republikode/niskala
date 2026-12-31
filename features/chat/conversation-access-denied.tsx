import Link from 'next/link'
import { Lock } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export function ConversationAccessDenied() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <EmptyState
        icon={Lock}
        titleAs="h1"
        title="Kamu tidak punya akses ke percakapan ini"
        description="Percakapan hanya bisa dibaca oleh anggotanya. Kembali ke daftar chat untuk memilih percakapan lain."
        action={
          <Link href="/chat" className={buttonVariants({ variant: 'primary' })}>
            Ke daftar chat
          </Link>
        }
        className="py-16"
      />
    </div>
  )
}
