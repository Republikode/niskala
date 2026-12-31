import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'

const highlights = [
  {
    title: 'Proyek dan Tasks yang saling terhubung',
    description: 'Status, tenggat, dan prioritas tugas terlihat berdampingan dengan proyeknya.',
  },
  {
    title: 'Chat untuk keputusan tim',
    description: 'Percakapan tersimpan di satu ruang kerja, bukan hilang di obrolan terpisah.',
  },
  {
    title: 'Pustaka untuk berkas proyek',
    description: 'Dokumen, desain, dan catatan terhubung ke proyek dan mudah dicari.',
  },
]

export function LoginAside() {
  return (
    <aside className="hidden w-[46%] max-w-[540px] shrink-0 flex-col justify-between border-r border-border bg-foreground p-10 md:flex xl:p-12">
      <Brand tone="inverse" href="/login" />

      <div className="flex flex-col gap-9">
        <div className="flex flex-col gap-3.5">
          <p className="text-sm leading-5 font-medium text-surface/65">Ruang kerja tim Niskala</p>
          <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance text-surface xl:text-4xl">
            Proyek, tugas, Chat, dan berkas dalam satu ruang kerja.
          </h2>
          <p className="max-w-md text-base leading-relaxed text-pretty text-surface/70">
            Lihat yang mendesak di Tasks, lanjutkan percakapan di Chat, dan temukan berkas di Pustaka.
          </p>
        </div>

        <ul className="flex flex-col">
          {highlights.map((item) => (
            <li key={item.title} className="flex flex-col gap-0.5 border-t border-surface/15 py-4">
              <p className="text-sm leading-5 font-medium text-surface">{item.title}</p>
              <p className="text-sm leading-relaxed text-surface/65">{item.description}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-3">
        <MockModeBadge size="full" />
        <span className="text-xs leading-4 text-surface/60">Prototipe frontend</span>
      </div>
    </aside>
  )
}
