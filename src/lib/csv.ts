const BOM = '\uFEFF'

function cell(v: string | number): string {
  const s = typeof v === 'number' ? String(Number.isFinite(v) ? v : 0) : v
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Builds a CSV document: BOM first, ',' separator, CRLF line endings. */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const lines = [headers, ...rows].map((r) => r.map(cell).join(','))
  return BOM + lines.join('\r\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // The download is asynchronous; revoking immediately can cancel it in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
