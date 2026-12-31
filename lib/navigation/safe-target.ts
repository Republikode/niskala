const INTERNAL_ROUTE_ROOTS = [
  '/dashboard',
  '/chat',
  '/library',
  '/projects',
  '/tasks',
  '/notifications',
  '/team',
  '/settings',
] as const

const SAFE_ORIGIN = 'https://niskala.invalid'

// Notification links come from API data, so only known in-app routes are
// accepted. Anything external, protocol-relative or malformed becomes null.
export function toSafeInternalPath(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) return null
  if (trimmed.includes('\\') || /[\u0000-\u001f\u007f]/.test(trimmed)) return null

  let url: URL
  try {
    url = new URL(trimmed, SAFE_ORIGIN)
  } catch {
    return null
  }
  if (url.origin !== SAFE_ORIGIN) return null

  const isKnownRoute = INTERNAL_ROUTE_ROOTS.some(
    (root) => url.pathname === root || url.pathname.startsWith(`${root}/`),
  )
  if (!isKnownRoute) return null

  return `${url.pathname}${url.search}${url.hash}`
}
