import { isHttp } from '@/lib/api/config'

import type { LibraryService } from './contract'
import { httpLibraryService } from './http'
import { mockLibraryService } from './mock'

export type * from './contract'

export const libraryService: LibraryService = isHttp('library')
  ? httpLibraryService
  : mockLibraryService
