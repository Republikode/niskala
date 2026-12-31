export const DEFAULT_AUTH_REDIRECT = '/dashboard'

// Only allow same-origin, internal paths as a post-login destination.
export function sanitizeNextPath(value: string | null | undefined): string {
  if (!value) return DEFAULT_AUTH_REDIRECT
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return DEFAULT_AUTH_REDIRECT
  }
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) {
    return DEFAULT_AUTH_REDIRECT
  }
  return value
}
