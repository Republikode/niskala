import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'

import { isApiError, toRouteError } from '@/lib/api/errors'
import { authService } from '@/services/auth'
import type { UserSummary } from '@/types'

import { getSession } from './session'

// Server-side session check shared by layouts and pages.
// An expired or rejected session becomes `null` so callers can redirect;
// any other failure is rethrown so the error boundary can surface it.
export const getCurrentUser = cache(async (): Promise<UserSummary | null> => {
  const session = await getSession()
  if (!session) return null

  try {
    return await authService.me()
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null
    throw toRouteError(error)
  }
})

export const requireUser = cache(async (): Promise<UserSummary> => {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
})
