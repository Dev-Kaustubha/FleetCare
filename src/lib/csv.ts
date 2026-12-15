type Cell = string | number | null | undefined

function esc(c: Cell): string {
  let s = c === null || c === undefined ? '' : String(c)
  // Text that starts with = + - @ would run as a formula in Excel, so it is marked as plain text.
  if (typeof c === 'string' && c !== '-' && /^[=+\-@\t\r]/.test(c)) s = "'" + s
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// Downloads rows as a CSV file. The leading BOM makes Excel read Hindi text correctly.
export function downloadCsv(filename: string, rows: Cell[][]) {
  const text = '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
