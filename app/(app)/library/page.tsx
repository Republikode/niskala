import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { LibraryView, type LibraryFilters } from '@/features/library/library-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isFileKind } from '@/lib/constants/library'
import { libraryService } from '@/services/library'
import { projectService } from '@/services/projects'
import type { FileItem, FileKind, Project } from '@/types'

export const metadata: Metadata = {
  title: 'Pustaka',
  description:
    'Berkas dan dokumen bersama tim: cari, filter jenis dan proyek, unggah berkas, unduh contoh, dan hapus.',
}

type LibraryPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

async function loadProjects(): Promise<Project[]> {
  try {
    const page = await projectService.list({ limit: 50 })
    return page.data
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

async function loadFiles(
  filters: LibraryFilters,
  selectedFileId: string,
): Promise<{ files: FileItem[]; selectedFile: FileItem | null }> {
  try {
    const listPromise = libraryService.listFiles({
      search: filters.search || undefined,
      kind: filters.kind || undefined,
      projectId: filters.projectId || undefined,
      limit: 100,
    })
    const filePromise = selectedFileId
      ? libraryService.getFile(selectedFileId).catch((error: unknown) => {
          if (isApiError(error) && error.status === 404) return null
          throw toRouteError(error)
        })
      : Promise.resolve(null)

    const [filesPage, selectedFile] = await Promise.all([listPromise, filePromise])
    return { files: filesPage.data, selectedFile }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const params = await searchParams
  const search = readParam(params.q)
  const rawKind = readParam(params.kind)
  const rawProject = readParam(params.project)
  const selectedFileId = readParam(params.file)

  await requireUser()
  const projects = await loadProjects()

  const filters: LibraryFilters = {
    search,
    kind: isFileKind(rawKind) ? (rawKind as FileKind) : '',
    projectId: projects.some((project) => project.id === rawProject) ? rawProject : '',
  }

  const { files, selectedFile } = await loadFiles(filters, selectedFileId)

  return (
    <LibraryView
      files={files}
      projects={projects}
      filters={filters}
      initialSelectedFile={selectedFile}
      renderedAt={new Date().toISOString()}
    />
  )
}
