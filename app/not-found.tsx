import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { Brand } from '@/components/layout/brand'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background px-4 py-10 text-center">
      <Brand href="/dashboard" />

      <div className="flex max-w-md flex-col items-center gap-3">
        <p className="rounded-full border border-border bg-surface px-3 py-1 text-xs leading-5 font-medium text-muted-foreground">
          Galat 404
        </p>
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Halaman yang kamu cari tidak ada
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Alamatnya mungkin salah ketik, atau halaman sudah dipindahkan. Kembali ke Dashboard untuk
          melanjutkan.
        </p>
      </div>

      <Link href="/dashboard" className={buttonVariants({ variant: 'primary' })}>
        Kembali ke Dashboard
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </main>
  )
}
