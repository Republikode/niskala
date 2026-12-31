// All displayed dates use the viewer's working timezone (WITA for the
// prototype workspace). Fixtures store ISO 8601 UTC strings.

const TIME_ZONE = 'Asia/Makassar'

const longDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE,
})

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE,
})

const dayMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: TIME_ZONE,
})

const clockFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
})

const hourFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
})

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: TIME_ZONE,
})

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

function isValidDate(value: Date): boolean {
  return !Number.isNaN(value.getTime())
}

// Calendar day key (YYYY-MM-DD) in the workspace timezone.
export function toDateKey(value: string | Date): string {
  return dateKeyFormatter.format(toDate(value))
}

export function formatLongDate(value: string | Date): string {
  const date = toDate(value)
  return isValidDate(date) ? longDateFormatter.format(date) : '-'
}

export function formatShortDate(value: string | Date): string {
  const date = toDate(value)
  return isValidDate(date) ? shortDateFormatter.format(date) : '-'
}

export function formatClockTime(value: string | Date): string {
  const date = toDate(value)
  return isValidDate(date) ? clockFormatter.format(date).replace(':', '.') : '-'
}

export function getGreeting(now: Date = new Date()): string {
  const hour = Number(hourFormatter.format(now))

  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

// Day separator label for chat threads: "Hari ini", "Kemarin", or a full date.
export function formatDayLabel(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value)
  if (!isValidDate(date)) return ''

  const dateKey = toDateKey(date)
  if (dateKey === toDateKey(now)) return 'Hari ini'
  if (dateKey === toDateKey(new Date(now.getTime() - 24 * HOUR_MS))) return 'Kemarin'
  return longDateFormatter.format(date)
}

export function formatRelativeTime(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value)
  if (!isValidDate(date)) return ''

  const diffMs = now.getTime() - date.getTime()
  if (diffMs < MINUTE_MS) return 'baru saja'

  const minutes = Math.floor(diffMs / MINUTE_MS)
  if (minutes < 60) return `${minutes} menit lalu`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`

  const days = Math.floor(hours / 24)
  if (days === 1) return 'kemarin'
  if (days < 7) return `${days} hari lalu`

  return formatShortDate(date)
}

// Makassar (WITA) has no daylight saving time, so a fixed UTC+8 offset is exact.
const WITA_OFFSET_HOURS = 8
const DATETIME_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

const dateTimeInputFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
})

// ISO timestamp → `datetime-local` value showing WITA wall-clock time.
export function toDateTimeInputValue(value: string | Date | null | undefined): string {
  if (!value) return ''
  const date = toDate(value)
  if (!isValidDate(date)) return ''

  const parts = dateTimeInputFormatter.formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${pick('year')}-${pick('month')}-${pick('day')}T${pick('hour')}:${pick('minute')}`
}

// `datetime-local` value (interpreted as WITA wall-clock time) → ISO UTC.
// Returns null when the value is malformed or not a real calendar time.
export function fromDateTimeInputValue(value: string): string | null {
  const match = DATETIME_INPUT_PATTERN.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])

  const date = new Date(
    Date.UTC(year, month - 1, day, hour - WITA_OFFSET_HOURS, minute, 0, 0),
  )
  if (!isValidDate(date) || toDateTimeInputValue(date) !== value) return null
  return date.toISOString()
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'later'

export type DueInfo = {
  label: string
  tone: DueTone
}

export function getDueInfo(
  dueDate: string | null | undefined,
  now: Date = new Date(),
): DueInfo | null {
  if (!dueDate) return null

  const due = toDate(dueDate)
  if (!isValidDate(due)) return null

  const diffMs = due.getTime() - now.getTime()

  if (diffMs < 0) {
    const overdueMs = -diffMs
    const hours = Math.floor(overdueMs / HOUR_MS)
    if (hours < 1) return { label: 'Terlambat kurang dari 1 jam', tone: 'overdue' }
    if (hours < 24) return { label: `Terlambat ${hours} jam`, tone: 'overdue' }

    const days = Math.max(1, Math.floor(hours / 24))
    return { label: `Terlambat ${days} hari`, tone: 'overdue' }
  }

  const nowKey = toDateKey(now)
  const dueKey = toDateKey(due)

  if (dueKey === nowKey) {
    return { label: `Hari ini, ${formatClockTime(due)}`, tone: 'today' }
  }

  const tomorrowKey = toDateKey(new Date(now.getTime() + 24 * HOUR_MS))
  if (dueKey === tomorrowKey) {
    return { label: `Besok, ${formatClockTime(due)}`, tone: 'soon' }
  }

  return { label: `${dayMonthFormatter.format(due)}, ${formatClockTime(due)}`, tone: 'later' }
}
