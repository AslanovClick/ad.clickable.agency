/**
 * Word-prefix search used by MultiSelect and TreeChecklist: the query matches
 * when the whole label or any word in it starts with the query
 * ("ger" → "Germany", not "Nigeria"; "sta" → "United States"; "12" → "#12 Promo").
 */
export function matchesQuery(label: string, query: string): boolean {
  const q = query.trim().toLocaleLowerCase()
  if (!q) return true
  const l = label.toLocaleLowerCase()
  if (l.startsWith(q)) return true
  return l.split(/[\s\-_/·.,:;()#|]+/).some((w) => w.startsWith(q))
}
