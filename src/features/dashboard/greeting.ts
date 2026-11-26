export type DayPart = 'morning' | 'afternoon' | 'evening'

/** Local hour: morning before 12:00, afternoon before 18:00, evening otherwise. */
export function dayPart(d: Date): DayPart {
  const h = d.getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}
