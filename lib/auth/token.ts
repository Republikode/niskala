import { SESSION_TTL_MS } from './constants'

export type SessionPayload = {
  sub: string
  iat: number
  exp: number
}

// The mock session token is a readable base64url payload without a signature.
// It only exists to exercise the login/protection flow in mock mode and is NOT
// a security control. The real backend issues and verifies its own session.

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeBase64Url(input: string): string | null {
  try {
    const padded =
      input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

export function issueSessionToken(
  userId: string,
  now = Date.now(),
): { token: string; expiresAt: string } {
  const payload: SessionPayload = { sub: userId, iat: now, exp: now + SESSION_TTL_MS }
  return {
    token: encodeBase64Url(JSON.stringify(payload)),
    expiresAt: new Date(payload.exp).toISOString(),
  }
}

export function decodeSessionToken(
  token: string | null | undefined,
  now = Date.now(),
): SessionPayload | null {
  if (!token) return null

  const json = decodeBase64Url(token)
  if (!json) return null

  try {
    const value: unknown = JSON.parse(json)
    if (typeof value !== 'object' || value === null) return null

    const { sub, iat, exp } = value as Partial<SessionPayload>
    if (typeof sub !== 'string' || typeof iat !== 'number' || typeof exp !== 'number') return null
    if (!Number.isFinite(exp) || exp <= now) return null

    return { sub, iat, exp }
  } catch {
    return null
  }
}
