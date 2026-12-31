const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

// Makassar (WITA) has no daylight saving time, so a fixed UTC+8 offset is exact.
const WITA_OFFSET_HOURS = 8

export function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * HOUR_MS).toISOString()
}

export function daysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString()
}

// Returns an ISO timestamp for 24h-wall-clock time in WITA, `offsetDays`
// from today (0 = today, 1 = tomorrow, -1 = yesterday).
export function witaDayAt(offsetDays: number, hour: number, minute = 0): string {
  const nowInWita = new Date(Date.now() + WITA_OFFSET_HOURS * HOUR_MS)
  return new Date(
    Date.UTC(
      nowInWita.getUTCFullYear(),
      nowInWita.getUTCMonth(),
      nowInWita.getUTCDate() + offsetDays,
      hour - WITA_OFFSET_HOURS,
      minute,
      0,
      0,
    ),
  ).toISOString()
}
