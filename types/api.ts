export type ApiResponse<T> = { data: T }

export type Paginated<T> = {
  data: T[]
  meta: { nextCursor: string | null; total?: number }
}

export type ApiErrorResponse = {
  code: string
  message: string
  fieldErrors?: Record<string, string>
}

export type ListParams = {
  cursor?: string
  limit?: number
  search?: string
}
