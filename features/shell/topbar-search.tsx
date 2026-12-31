'use client'

import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { NAV_ITEMS, type NavItem } from '@/lib/constants/navigation'
import { cn } from '@/lib/utils'

// Quick navigation: filters the app's destinations by label, description and
// keywords, so every keystroke leads to a real page.
function matchesQuery(item: NavItem, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [item.label, item.description, ...item.keywords].some((text) =>
    text.toLowerCase().includes(needle),
  )
}

function optionId(inputId: string, href: string): string {
  return `${inputId}-opt${href.replace(/[^a-z0-9]+/gi, '-')}`
}

type TopbarSearchProps = {
  className?: string
  idPrefix?: string
}

export function TopbarSearch({ className, idPrefix }: TopbarSearchProps) {
  const router = useRouter()
  const generatedId = useId()
  const inputId = idPrefix ? `${idPrefix}-search` : `${generatedId}-search`
  const listboxId = `${inputId}-listbox`

  const containerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const results = useMemo(() => NAV_ITEMS.filter((item) => matchesQuery(item, query)), [query])
  const activeItem = results[activeIndex]

  function closePanel() {
    setOpen(false)
    setActiveIndex(0)
  }

  function navigateTo(item: NavItem | undefined) {
    if (!item) return
    closePanel()
    setQuery('')
    router.push(item.href)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter may confirm a CJK IME composition; never treat that as "go".
    if (event.nativeEvent.isComposing) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else if (results.length > 0) {
        setActiveIndex((index) => (index + 1) % results.length)
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (results.length > 0) {
        setActiveIndex((index) => (index - 1 + results.length) % results.length)
      }
    } else if (event.key === 'Enter') {
      if (open && activeItem) {
        event.preventDefault()
        navigateTo(activeItem)
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        closePanel()
      }
    }
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative', className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closePanel()
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        Cari halaman
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={inputId}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={open && activeItem ? optionId(inputId, activeItem.href) : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Cari halaman…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        className="pl-9 [&::-webkit-search-cancel-button]:appearance-none"
      />

      {open ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-card border border-border bg-surface p-1.5 shadow-popover">
          <p className="px-2.5 pt-1.5 pb-1 text-xs leading-4 font-medium text-muted-foreground">
            Halaman
          </p>
          <ul id={listboxId} role="listbox" aria-label="Hasil pencarian halaman" className="flex flex-col">
            {results.length > 0 ? (
              results.map((item, index) => {
                const Icon = item.icon
                const selected = index === activeIndex
                return (
                  <li
                    key={item.href}
                    id={optionId(inputId, item.href)}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => navigateTo(item)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-control px-2.5 py-2 transition-colors',
                      selected ? 'bg-muted' : 'bg-surface',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-control border border-border bg-surface',
                        selected ? 'text-primary' : 'text-muted-foreground',
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm leading-5 font-medium text-foreground">
                        {item.label}
                      </span>
                      <span className="truncate text-xs leading-4 text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </li>
                )
              })
            ) : (
              <li
                role="presentation"
                className="px-2.5 py-4 text-sm leading-relaxed text-muted-foreground"
              >
                Tidak ada halaman yang cocok dengan “{query.trim()}”.
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
