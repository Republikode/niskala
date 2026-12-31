'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { LibraryBig, Plus, SearchX, Upload, X } from 'lucide-react'

import { SearchInput } from '@/components/shared/search-input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { useSyncedState } from '@/hooks/use-synced-state'
import { FILE_KINDS, FILE_KIND_LABEL } from '@/lib/constants/library'
import { cn } from '@/lib/utils'
import type { FileItem, FileKind, Project } from '@/types'

import { downloadFileAction, type DownloadFileActionState } from './actions'
import { DeleteFileDialog } from './delete-file-dialog'
import { saveDownload } from './download'
import { FileDetailPanel } from './file-detail-panel'
import { FileUploadDialog } from './file-upload-dialog'
import { LibraryList } from './library-list'

export type LibraryFilters = {
  search: string
  kind: FileKind | ''
  projectId: string
}

type LibraryViewProps = {
  files: FileItem[]
  projects: Project[]
  filters: LibraryFilters
  initialSelectedFile: FileItem | null
  renderedAt: string
}

type NoticeState = { variant: 'success' | 'error'; message: string }

const SEARCH_DEBOUNCE_MS = 350
const DOWNLOAD_FALLBACK = 'Berkas contoh belum bisa diunduh. Coba lagi beberapa saat lagi.'

export function LibraryView({
  files: serverFiles,
  projects,
  filters,
  initialSelectedFile,
  renderedAt,
}: LibraryViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [files, setFiles] = useSyncedState(serverFiles)
  const [selectedFile, setSelectedFile] = useSyncedState<FileItem | null>(initialSelectedFile)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState(filters.search)
  const [previousFilterSearch, setPreviousFilterSearch] = useState(filters.search)
  const [lastRequestedSearch, setLastRequestedSearch] = useState(filters.search)
  // Latest requested filters: updated immediately on interaction so a pending
  // debounce or filter change builds on the newest values instead of stale props.
  const [query, setQuery] = useState<LibraryFilters>(filters)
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

  const now = new Date(renderedAt)
  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  const hasFilters = Boolean(query.search || query.kind || query.projectId)

  const dismissNotice = useCallback(() => setNotice(null), [])
  const dismissActionError = useCallback(() => setActionError(null), [])

  function syncFileParam(fileId: string | null) {
    const url = new URL(window.location.href)
    if (fileId) url.searchParams.set('file', fileId)
    else url.searchParams.delete('file')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
  }

  const navigate = useCallback(
    (next: Partial<LibraryFilters>) => {
      const merged: LibraryFilters = {
        search: (next.search ?? query.search).trim(),
        kind: next.kind ?? query.kind,
        projectId: next.projectId ?? query.projectId,
      }
      setQuery(merged)

      const params = new URLSearchParams()
      if (merged.search) params.set('q', merged.search)
      if (merged.kind) params.set('kind', merged.kind)
      if (merged.projectId) params.set('project', merged.projectId)
      if (selectedFile) params.set('file', selectedFile.id)

      const queryString = params.toString()
      startTransition(() => {
        router.replace(queryString ? `/library?${queryString}` : '/library', { scroll: false })
      })
    },
    [query, selectedFile, router],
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
    navigate({ search: '', kind: '', projectId: '' })
  }

  function matchesFilters(file: FileItem): boolean {
    if (query.kind && file.kind !== query.kind) return false
    if (query.projectId && file.projectId !== query.projectId) return false
    const search = query.search.trim().toLowerCase()
    if (search) {
      const haystack = `${file.name} ${file.owner.name}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    return true
  }

  function openFile(file: FileItem) {
    setSelectedFile(file)
    syncFileParam(file.id)
  }

  function closePanel() {
    setSelectedFile(null)
    syncFileParam(null)
  }

  function handleUploaded(file: FileItem) {
    setUploadOpen(false)
    setNotice({
      variant: 'success',
      message: `Berkas “${file.name}” berhasil diunggah (simulasi).`,
    })

    if (matchesFilters(file)) {
      setFiles((prev) => [file, ...prev])
    } else {
      // The new file would be hidden by the active filters; show everything.
      clearFilters()
    }
    router.refresh()
  }

  async function handleDownload(file: FileItem) {
    if (downloadingId) return
    setActionError(null)
    setDownloadingId(file.id)

    let result: DownloadFileActionState
    try {
      result = await downloadFileAction(file.id)
    } catch {
      result = { ok: false, message: DOWNLOAD_FALLBACK }
    }

    setDownloadingId(null)

    if (!result.ok) {
      setActionError(result.message ?? DOWNLOAD_FALLBACK)
      return
    }

    saveDownload(result.download)
    setNotice({
      variant: 'success',
      message: `Berkas contoh untuk “${file.name}” sedang diunduh.`,
    })
  }

  function handleDeleted(file: FileItem) {
    setDeleteTarget(null)
    setFiles((prev) => prev.filter((candidate) => candidate.id !== file.id))
    if (selectedFile?.id === file.id) {
      setSelectedFile(null)
      syncFileParam(null)
    }
    setNotice({ variant: 'success', message: `Berkas “${file.name}” sudah dihapus dari Pustaka.` })
    router.refresh()
  }

  const summary = pending
    ? 'Memuat berkas…'
    : files.length === 0
      ? hasFilters
        ? 'Tidak ada berkas yang cocok'
        : 'Belum ada berkas'
      : `${files.length} berkas${hasFilters ? ' sesuai filter' : ''}`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            Pustaka
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            Berkas dan dokumen bersama tim. Cari, filter, unggah, dan unduh berkas contoh.
          </p>
        </div>
        <Button className="self-start sm:self-auto" onClick={() => setUploadOpen(true)}>
          <Upload aria-hidden className="size-4" />
          Unggah berkas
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

      {actionError ? (
        <Notice variant="error" title="Unduhan gagal" onDismiss={dismissActionError}>
          {actionError}
        </Notice>
      ) : null}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchInput
            id="library-search"
            label="Cari berkas"
            placeholder="Cari nama berkas atau pemilik…"
            value={searchInput}
            onChange={setSearchInput}
            className="w-full lg:min-w-64 lg:flex-1"
          />
          <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:items-center">
            <Select
              aria-label="Filter jenis berkas"
              value={query.kind}
              onChange={(event) => navigate({ kind: event.target.value as FileKind | '' })}
              className="lg:w-44"
            >
              <option value="">Semua jenis</option>
              {FILE_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {FILE_KIND_LABEL[kind]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter proyek"
              value={query.projectId}
              onChange={(event) => navigate({ projectId: event.target.value })}
              className="lg:w-56"
            >
              <option value="">Semua proyek</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"
          >
            {pending ? <Spinner className="size-4" /> : null}
            {summary}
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
        {files.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="Tidak ada berkas yang cocok"
              description="Coba kata kunci lain atau longgarkan filter jenis dan proyek."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Hapus filter
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={LibraryBig}
              title="Belum ada berkas"
              description="Unggah dokumen, gambar, atau spreadsheet pertama agar bisa diakses seluruh tim."
              action={
                <Button onClick={() => setUploadOpen(true)}>
                  <Plus aria-hidden className="size-4" />
                  Unggah berkas
                </Button>
              }
              className="py-14"
            />
          )
        ) : (
          <LibraryList
            files={files}
            projectNames={projectNames}
            downloadingId={downloadingId}
            onOpen={openFile}
            onDownload={handleDownload}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      <FileDetailPanel
        file={selectedFile}
        projectName={
          selectedFile?.projectId ? (projectNames.get(selectedFile.projectId) ?? null) : null
        }
        now={now}
        downloading={selectedFile ? downloadingId === selectedFile.id : false}
        onClose={closePanel}
        onDownload={handleDownload}
        onDelete={setDeleteTarget}
      />

      <FileUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        projects={projects}
        onUploaded={handleUploaded}
      />

      <DeleteFileDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        file={deleteTarget}
        onDeleted={handleDeleted}
      />
    </div>
  )
}
