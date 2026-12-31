export type ApiModule =
  | 'auth'
  | 'chat'
  | 'dashboard'
  | 'library'
  | 'notifications'
  | 'projects'
  | 'settings'
  | 'tasks'
  | 'users'

export type ApiMode = 'mock' | 'http'

// NEXT_PUBLIC_* values are inlined at build time, so read them as literal
// property accesses and treat anything unexpected as the safe "mock" default.
function readGlobalMode(): ApiMode {
  return process.env.NEXT_PUBLIC_API_MODE === 'http' ? 'http' : 'mock'
}

function readHttpModules(): string[] {
  return (process.env.NEXT_PUBLIC_API_HTTP_MODULES ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean)
}

const globalMode = readGlobalMode()
const httpModules = readHttpModules()

export function getApiMode(): ApiMode {
  return globalMode
}

export function isHttp(module: ApiModule): boolean {
  return globalMode === 'http' || httpModules.includes(module)
}

export function isMockMode(): boolean {
  return globalMode === 'mock'
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '')
}
