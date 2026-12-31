// Generates the next sequential mock ID for a collection ("t_016", "p_001").
// Non-numeric fixture IDs are ignored and the result never collides with an
// existing ID.
export function nextMockId(prefix: string, existing: readonly { id: string }[]): string {
  const taken = new Set(existing.map((item) => item.id))
  const pattern = new RegExp(`^${prefix}_(\\d+)$`)

  let highest = 0
  for (const id of taken) {
    const match = pattern.exec(id)
    if (match) highest = Math.max(highest, Number(match[1]))
  }

  let sequence = highest + 1
  let candidate = `${prefix}_${String(sequence).padStart(3, '0')}`
  while (taken.has(candidate)) {
    sequence += 1
    candidate = `${prefix}_${String(sequence).padStart(3, '0')}`
  }
  return candidate
}
