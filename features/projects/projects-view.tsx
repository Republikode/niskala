'use client'

import { useCallback, useEffect, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { FolderKanban, Plus, SearchX, X } from 'lucide-react'

import { SearchInput } from '@/components/shared/search-input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import { Spinner } from '@/components/ui/spinner'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL } from '@/lib/constants/projects'
import { cn } from '@/lib/utils'
import type { Project, ProjectStatus, UserSummary } from '@/types'

import { ProjectFormDialog } from './project-form-dialog'

type ProjectFilters = {
  search: string
  status: ProjectStatus | ''
}

type ProjectsViewProps = {
  users: UserSummary[]
  currentUserId: string
  filters: ProjectFilters
  total: number
  children: ReactNode
}

type ProjectDialogState = { mode: 'create' } | { mode: 'edit'; project: Project } | null

type NoticeState = { variant: 'success' | 'error'; message: string }

const SEARCH_DEBOUNCE_MS = 350

export function ProjectsView({ users, currentUserId, filters, total, children }: ProjectsViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [searchInput, setSearchInput] = useState(filters.search)
  const [previousFilterSearch, setPreviousFilterSearch] = useState(filters.search)
  const [lastRequestedSearch, setLastRequestedSearch] = useState(filters.search)
  // Latest requested filters: updated immediately on interaction so a pending
  // debounce or filter click builds on the newest values instead of stale props.
  const [query, setQuery] = useState<ProjectFilters>(filters)
  const [previousFilters, setPreviousFilters] = useState(filters)
  const [dialog, setDialog] = useState<ProjectDialogState>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)

  if (filters !== previousFilters) {
    setPreviousFilters(filters)
    setQuery(filters)
  }

  // Adopt URL changes that did not come from our own debounced typing (e.g. Back).
  if (filters.search !== previousFilterSearch) {
    setPreviousFilterSearch(filters.search)
    if (filters.search !== lastRequestedSearch.trim()) {
      setSearchInput(filters.search)
    }
  }

  const hasFilters = Boolean(query.search || query.status)

  const navigate = useCallback(
    (next: Partial<ProjectFilters>) => {
      const merged: ProjectFilters = {
        search: (next.search ?? query.search).trim(),
        status: next.status ?? query.status,
      }
      setQuery(merged)

      const params = new URLSearchParams()
      if (merged.search) params.set('q', merged.search)
      if (merged.status) params.set('status', merged.status)
      const queryString = params.toString()
      startTransition(() => {
        router.replace(queryString ? `/projects?${queryString}` : '/projects', { scroll: false })
      })
    },
    [query, router],
  )

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === query.search) return
    const timer = window.setTimeout(() => {
      setLastRequestedSearch(trimmed)
      navigate({ search: trimmed })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput, query.search, navigate])

  const dismissNotice = useCallback(() => setNotice(null), [])

  function clearFilters() {
    setSearchInput('')
    setLastRequestedSearch('')
    navigate({ search: '', status: '' })
  }

  function handleSaved(project: Project, mode: 'create' | 'edit') {
    setDialog(null)
    setNotice({
      variant: 'success',
      message:
        mode === 'create'
          ? `Proyek “${project.name}” berhasil dibuat.`
          : `Perubahan proyek “${project.name}” sudah tersimpan.`,
    })
    if (mode === 'create' && hasFilters) {
      clearFilters()
      return
    }
    startTransition(() => router.refresh())
  }

  const resultSummary = pending
    ? 'Memuat proyek…'
    : total === 0
      ? hasFilters
        ? 'Tidak ada proyek yang cocok'
        : 'Belum ada proyek'
      : `${total} proyek${hasFilters ? ' sesuai filter' : ''}`

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            Proyek
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            Daftar dan progres proyek tim
          </p>
        </div>
        <Button className="self-start sm:self-auto" onClick={() => setDialog({ mode: 'create' })}>
          <Plus aria-hidden className="size-4" />
          Proyek baru
        </Button>
      </header>

      {notice ? (
        <Notice
          variant={notice.variant}
          onDismiss={dismissNotice}
          autoHideMs={notice.variant === 'success' ? 5000 : undefined}
        >
          {notice.message}
        </Notice>
      ) : null}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            id="projects-search"
            label="Cari proyek"
            placeholder="Cari nama atau deskripsi proyek…"
            value={searchInput}
            onChange={setSearchInput}
            className="w-full lg:max-w-sm"
          />
          <div
            role="group"
            aria-label="Filter status proyek"
            className="flex flex-wrap items-center gap-2"
          >
            <FilterChip active={query.status === ''} onClick={() => navigate({ status: '' })}>
              Semua
            </FilterChip>
            {PROJECT_STATUSES.map((status) => (
              <FilterChip
                key={status}
                active={query.status === status}
                onClick={() => navigate({ status })}
              >
                {PROJECT_STATUS_LABEL[status]}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"
          >
            {pending ? <Spinner className="size-4" /> : null}
            {resultSummary}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary-hover underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-4" />
              Hapus filter
            </button>
          ) : null}
        </div>
      </div>

      <div
        aria-busy={pending || undefined}
        className={cn('transition-opacity', pending && 'opacity-60')}
      >
        {total === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="Tidak ada proyek yang cocok"
              description="Coba kata kunci lain atau hapus filter status untuk melihat semua proyek tim."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Hapus filter
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={FolderKanban}
              title="Belum ada proyek"
              description="Mulai dengan membuat proyek pertama. Tugas dan aktivitas tim akan tercatat di dalamnya."
              action={
                <Button onClick={() => setDialog({ mode: 'create' })}>
                  <Plus aria-hidden className="size-4" />
                  Proyek baru
                </Button>
              }
              className="py-14"
            />
          )
        ) : (
          children
        )}
      </div>

      <ProjectFormDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
        project={dialog?.mode === 'edit' ? dialog.project : null}
        users={users}
        currentUserId={currentUserId}
        onSaved={handleSaved}
      />
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active
          ? 'border-primary/30 bg-primary-soft text-primary-hover'
          : 'border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
