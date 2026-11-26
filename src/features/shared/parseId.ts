/** Parses a valid positive id from a query value such as `?id=`; anything else is null. */
export function parseId(raw: string | null): number | null {
  return raw !== null && /^\d{1,9}$/.test(raw) ? Number(raw) : null
}
