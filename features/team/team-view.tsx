'use client'

import { useCallback, useEffect, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { SearchX, UsersRound, X } from 'lucide-react'

import { SearchInput } from '@/components/shared/search-input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { USER_ROLES, USER_ROLE_LABEL } from '@/lib/constants/team'
import { cn } from '@/lib/utils'
import type { UserRole, UserSummary } from '@/types'

import { TeamMemberCard } from './team-member-card'

export type TeamFilters = {
  search: string
  role: UserRole | ''
}

type TeamViewProps = {
  members: UserSummary[]
  currentUserId: string
  filters: TeamFilters
  total: number
}

type FilterState = {
  search: string
  role: UserRole | ''
}

const SEARCH_DEBOUNCE_MS = 350

export function TeamView({ members, currentUserId, filters, total }: TeamViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [searchInput, setSearchInput] = useState(filters.search)
  const [previousFilterSearch, setPreviousFilterSearch] = useState(filters.search)
  const [lastRequestedSearch, setLastRequestedSearch] = useState(filters.search)
  // Latest requested filters: updated immediately on interaction so a pending
  // debounce or filter click builds on the newest values instead of stale props.
  const [query, setQuery] = useState<FilterState>(filters)
  const [previousFilters, setPreviousFilters] = useState(filters)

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

  const hasFilters = Boolean(query.search || query.role)

  const navigate = useCallback(
    (next: Partial<FilterState>) => {
      const merged: FilterState = {
        search: (next.search ?? query.search).trim(),
        role: next.role ?? query.role,
      }
      setQuery(merged)

      const params = new URLSearchParams()
      if (merged.search) params.set('q', merged.search)
      if (merged.role) params.set('role', merged.role)
      const queryString = params.toString()
      startTransition(() => {
        router.replace(queryString ? `/team?${queryString}` : '/team', { scroll: false })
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

  function clearFilters() {
    setSearchInput('')
    setLastRequestedSearch('')
    navigate({ search: '', role: '' })
  }

  const resultSummary = pending
    ? 'Memuat anggota…'
    : total === 0
      ? hasFilters
        ? 'Tidak ada anggota yang cocok'
        : 'Belum ada anggota'
      : `${total} anggota${hasFilters ? ' sesuai filter' : ''}`

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Tim
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Direktori anggota workspace. Buka kartu anggota untuk melihat profil, proyek, dan tugas
          yang sedang berjalan.
        </p>
      </header>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            id="team-search"
            label="Cari anggota tim"
            placeholder="Cari nama, jabatan, atau peran…"
            value={searchInput}
            onChange={setSearchInput}
            className="w-full lg:max-w-sm"
          />
          <div role="group" aria-label="Filter peran anggota" className="flex flex-wrap items-center gap-2">
            <FilterChip active={query.role === ''} onClick={() => navigate({ role: '' })}>
              Semua
            </FilterChip>
            {USER_ROLES.map((role) => (
              <FilterChip
                key={role}
                active={query.role === role}
                onClick={() => navigate({ role })}
              >
                {USER_ROLE_LABEL[role]}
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

      <div aria-busy={pending || undefined} className={cn('transition-opacity', pending && 'opacity-60')}>
        {total === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="Tidak ada anggota yang cocok"
              description="Coba kata kunci lain atau hapus filter peran untuk melihat seluruh anggota tim."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Hapus filter
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={UsersRound}
              title="Belum ada anggota tim"
              description="Anggota yang bergabung ke workspace akan muncul di direktori ini."
              className="py-14"
            />
          )
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {members.map((member) => (
              <TeamMemberCard
                key={member.id}
                member={member}
                isCurrentUser={member.id === currentUserId}
              />
            ))}
          </ul>
        )}
      </div>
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
