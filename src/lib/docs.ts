export type DocStatus = 'valid' | 'expiring_soon' | 'expired'

export type DocRow = {
  id: string
  vehicle_id: string
  category_id: string | null
  name: string
  document_number: string | null
  issuing_authority: string | null
  issue_date: string | null
  expiry_date: string
  file_path: string | null
  notes: string | null
  days_remaining: number | null
  status: DocStatus
}

export type Category = { id: string; name: string; is_preset: boolean }

const PRESET_ORDER = ['National Permit', 'State Permit', 'Insurance', 'Fitness', 'Tax', 'PUC']

export function sortCategories(list: Category[]): Category[] {
  const rank = (c: Category) => {
    const i = PRESET_ORDER.indexOf(c.name)
    return i === -1 ? 100 : i
  }
  return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return '—'
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
