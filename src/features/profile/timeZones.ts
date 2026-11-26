export interface TimeZoneOption {
  value: string
  /** `Europe/Kyiv (GMT+02:00)` */
  label: string
}

/** `GMT+02:00` for the zone on the given date (DST aware); `GMT+00:00` for UTC-like zones. */
export function gmtOffsetLabel(timeZone: string, date: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(date)
    const raw = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT'
    return raw === 'GMT' ? 'GMT+00:00' : raw.replace('−', '-')
  } catch {
    return 'GMT+00:00'
  }
}

function offsetMinutes(label: string): number {
  const m = /^GMT([+-])(\d{2}):(\d{2})$/.exec(label)
  if (!m) return 0
  const v = Number(m[2]) * 60 + Number(m[3])
  return m[1] === '-' ? -v : v
}

function supportedZones(): string[] {
  try {
    const list = Intl.supportedValuesOf('timeZone')
    if (list.length > 0) return list
  } catch {
    // Older engines: fall through to the short fallback list.
  }
  return ['UTC', 'Europe/Kyiv', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'Asia/Dubai', 'Asia/Tokyo']
}

/**
 * Every IANA zone with its current offset, ordered by offset then name.
 * `ensure` zones (the saved one, UTC) are added when the engine does not list them.
 */
export function buildTimeZoneOptions(now: Date, ensure: string[] = []): TimeZoneOption[] {
  const zones = new Set(supportedZones())
  for (const z of ['UTC', ...ensure]) if (z) zones.add(z)
  return [...zones]
    .map((tz) => {
      const offset = gmtOffsetLabel(tz, now)
      return { value: tz, label: `${tz} (${offset})`, minutes: offsetMinutes(offset) }
    })
    .sort((a, b) => a.minutes - b.minutes || a.value.localeCompare(b.value))
    .map(({ value, label }) => ({ value, label }))
}
