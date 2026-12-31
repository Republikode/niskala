import Link from 'next/link'
import { FolderX } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export default function ProjectNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <EmptyState
        icon={FolderX}
        titleAs="h1"
        title="Proyek tidak ditemukan"
        description="Proyek ini mungkin sudah dihapus, atau tautannya salah ketik. Kembali ke daftar proyek untuk memilih proyek lain."
        action={
          <Link href="/projects" className={buttonVariants({ variant: 'primary' })}>
            Kembali ke daftar proyek
          </Link>
        }
        className="py-16"
      />
    </div>
  )
}
