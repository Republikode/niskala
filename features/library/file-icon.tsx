import {
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import type { FileKind } from '@/types'

const KIND_ICON: Record<FileKind, LucideIcon> = {
  document: FileText,
  spreadsheet: FileSpreadsheet,
  presentation: Presentation,
  pdf: FileText,
  image: FileImage,
  archive: FileArchive,
  other: File,
}

const KIND_TONE: Record<FileKind, string> = {
  document: 'text-muted-foreground',
  spreadsheet: 'text-success',
  presentation: 'text-warning',
  pdf: 'text-primary-hover',
  image: 'text-muted-foreground',
  archive: 'text-muted-foreground',
  other: 'text-muted-foreground',
}

const TILE_SIZES = {
  sm: 'size-9',
  md: 'size-10',
  lg: 'size-12',
} as const

const ICON_SIZES = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
} as const

type FileIconProps = {
  kind: FileKind
  size?: keyof typeof TILE_SIZES
  className?: string
}

export function FileIcon({ kind, size = 'md', className }: FileIconProps) {
  const Icon = KIND_ICON[kind]

  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-control border border-border bg-muted',
        TILE_SIZES[size],
        className,
      )}
    >
      <Icon className={cn(ICON_SIZES[size], KIND_TONE[kind])} />
    </span>
  )
}
