import type { ApiModule } from '@/lib/api/config'
import { ApiError } from '@/lib/api/errors'

export type MockScenario =
  | 'success'
  | 'empty'
  | 'slow'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'server-error'
  | 'network-error'

const SCENARIOS: readonly MockScenario[] = [
  'success',
  'empty',
  'slow',
  'validation',
  'unauthorized',
  'forbidden',
  'not-found',
  'server-error',
  'network-error',
]

// Fixed latencies keep timing deterministic while still exercising loading UI.
export const NORMAL_LATENCY_MS = 350
export const SLOW_LATENCY_MS = 2400

function isMockScenario(value: string): value is MockScenario {
  return (SCENARIOS as readonly string[]).includes(value)
}

function readPerModuleScenarios(): Map<string, MockScenario> {
  const map = new Map<string, MockScenario>()
  const entries = (process.env.NEXT_PUBLIC_MOCK_SCENARIOS ?? '').split(',')

  for (const entry of entries) {
    const [moduleName, scenario] = entry.split(':').map((part) => part.trim().toLowerCase())
    if (moduleName && scenario && isMockScenario(scenario)) {
      map.set(moduleName, scenario)
    }
  }

  return map
}

export function getScenario(module: ApiModule): MockScenario {
  const perModule = readPerModuleScenarios().get(module)
  if (perModule) return perModule

  const globalDefault = (process.env.NEXT_PUBLIC_MOCK_SCENARIO ?? '').trim().toLowerCase()
  return isMockScenario(globalDefault) ? globalDefault : 'success'
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Every mock operation awaits this so loading and error states are realistic.
// Returns the active scenario for data shaping ('empty' returns empty payloads).
export async function runMockScenario(module: ApiModule): Promise<MockScenario> {
  const scenario = getScenario(module)
  await wait(scenario === 'slow' ? SLOW_LATENCY_MS : NORMAL_LATENCY_MS)

  switch (scenario) {
    case 'unauthorized':
      throw new ApiError(401, {
        code: 'UNAUTHORIZED',
        message: 'Sesi tidak valid atau sudah berakhir.',
      })
    case 'forbidden':
      throw new ApiError(403, { code: 'FORBIDDEN', message: 'Akses ditolak.' })
    case 'not-found':
      throw new ApiError(404, { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' })
    case 'validation':
      throw new ApiError(422, {
        code: 'VALIDATION_ERROR',
        message: 'Data yang dikirim tidak valid.',
        fieldErrors: { email: 'Format email tidak valid.' },
      })
    case 'server-error':
      throw new ApiError(500, { code: 'SERVER_ERROR', message: 'Terjadi kesalahan pada server.' })
    case 'network-error':
      throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Permintaan gagal tanpa respons.' })
    default:
      return scenario
  }
}
