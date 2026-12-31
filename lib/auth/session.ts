import 'server-only'

import { cookies } from 'next/headers'

import { SESSION_COOKIE_NAME } from './constants'
import { decodeSessionToken, type SessionPayload } from './token'

export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies()
  return store.get(SESSION_COOKIE_NAME)?.value
}

export async function getSession(): Promise<SessionPayload | null> {
  return decodeSessionToken(await getSessionToken())
}

export async function createSession(token: string, expiresAt: string): Promise<void> {
  const store = await cookies()
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  })
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE_NAME)
}
