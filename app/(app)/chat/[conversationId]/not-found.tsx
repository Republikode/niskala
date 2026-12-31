import Link from 'next/link'
import { MessagesSquare } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export default function ConversationNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <EmptyState
        icon={MessagesSquare}
        titleAs="h1"
        title="Percakapan tidak ditemukan"
        description="Percakapan ini mungkin sudah dihapus, atau tautannya salah ketik. Kembali ke daftar chat untuk memilih percakapan lain."
        action={
          <Link href="/chat" className={buttonVariants({ variant: 'primary' })}>
            Kembali ke daftar chat
          </Link>
        }
        className="py-16"
      />
    </div>
  )
}
