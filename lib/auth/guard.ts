import 'server-only'

import { ApiError } from '@/lib/api/errors'

import { getSession } from './session'

// Service-layer session check: API adapters throw 401 when the session is
// missing or expired, mirroring what the real backend does.
export async function requireSessionUserId(): Promise<string> {
  const session = await getSession()
  if (!session) {
    throw new ApiError(401, { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau sudah berakhir.' })
  }
  return session.sub
}
