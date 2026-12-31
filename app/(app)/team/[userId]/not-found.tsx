import Link from 'next/link'
import { UserRoundX } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export default function MemberNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <EmptyState
        icon={UserRoundX}
        titleAs="h1"
        title="Anggota tidak ditemukan"
        description="Profil ini mungkin sudah tidak tersedia, atau tautannya salah ketik. Kembali ke direktori tim untuk memilih anggota lain."
        action={
          <Link href="/team" className={buttonVariants({ variant: 'primary' })}>
            Kembali ke direktori tim
          </Link>
        }
        className="py-16"
      />
    </div>
  )
}
