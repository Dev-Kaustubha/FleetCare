export type MaintState = 'ok' | 'due_soon' | 'overdue'

export type Activity = { id: string; name: string; is_preset: boolean }

// One row of the maintenance_status view: the latest record of an activity on a vehicle.
export type MaintStatusRow = {
  vehicle_id: string
  activity_id: string
  performed_on?: string | null
  odometer_km?: number | null
  next_due_date?: string | null
  next_due_km?: number | null
  status: MaintState
  km_remaining?: number | null
  days_remaining?: number | null
}

export type MaintRecord = {
  id: string
  performed_on: string
  odometer_km: number | null
  next_due_date: string | null
  next_due_km: number | null
  quantity: string | number | null
  cost: number | null
  provider: string | null
  notes: string | null
  receipt_path: string | null
}

const PRESET_ORDER = [
  'Engine Oil Top-up', 'Gear Oil Top-up', 'Crown Oil Top-up', 'Grease Wheels',
  'Air Filter', 'Oil Filter', 'Diesel Filter',
]

export function sortActivities(list: Activity[]): Activity[] {
  const rank = (a: Activity) => {
    const i = PRESET_ORDER.indexOf(a.name)
    return i === -1 ? 100 : i
  }
  return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
}

// Today's date in the phone's own time zone, as YYYY-MM-DD.
export function todayLocal(): string {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
