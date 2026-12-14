import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useI18n, type TKey } from '../i18n'
import { MaintBadge, MaintRemaining } from '../components/MaintBadge'
import { fmtDate } from '../lib/docs'
import type { Activity, MaintState, MaintStatusRow } from '../lib/maint'

const rank: Record<MaintState, number> = { overdue: 0, due_soon: 1, ok: 2 }

// Maintenance status of the whole fleet, most urgent first.
export default function Maintenance() {
  const { t } = useI18n()
  const [rows, setRows] = useState<MaintStatusRow[] | null>(null)
  const [veh, setVeh] = useState<Map<string, string>>(new Map())
  const [acts, setActs] = useState<Map<string, string>>(new Map())
  const [filter, setFilter] = useState<'all' | MaintState>('all')

  useEffect(() => {
    ;(async () => {
      const [s, v, a] = await Promise.all([
        supabase.from('maintenance_status').select('*'),
        supabase.from('vehicles').select('id, registration_number'),
        supabase.from('maintenance_activities').select('id, name, is_preset'),
      ])
      const list = ((s.data as MaintStatusRow[]) ?? []).sort((x, y) => rank[x.status] - rank[y.status])
      setRows(list)
      setVeh(new Map(((v.data as { id: string; registration_number: string }[]) ?? []).map((x) => [x.id, x.registration_number])))
      setActs(new Map(((a.data as Activity[]) ?? []).map((x) => [x.id, x.name])))
    })()
  }, [])

  const counts = useMemo(() => {
    const all = rows ?? []
    return {
      all: all.length,
      ok: all.filter((r) => r.status === 'ok').length,
      due_soon: all.filter((r) => r.status === 'due_soon').length,
      overdue: all.filter((r) => r.status === 'overdue').length,
    }
  }, [rows])
  const shown = (rows ?? []).filter((r) => filter === 'all' || r.status === filter)

  const opts: { v: 'all' | MaintState; label: TKey }[] = [
    { v: 'all', label: 'filterAll' },
    { v: 'overdue', label: 'maintStatusOverdue' },
    { v: 'due_soon', label: 'maintStatusSoon' },
    { v: 'ok', label: 'maintStatusOk' },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-5 text-2xl font-bold text-navy">{t('maintenance')}</h1>
      {rows === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : rows.length === 0 ? (
        <div className="card py-12 text-center text-sm text-muted">{t('noMaintFleet')}</div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {opts.map((o) => (
              <button
                key={o.v}
                onClick={() => setFilter(o.v)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  filter === o.v ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-surface'
                }`}
              >
                {t(o.label)} ({counts[o.v]})
              </button>
            ))}
          </div>
          <div className="grid gap-3">
            {shown.map((r) => (
              <Link key={`${r.vehicle_id}-${r.activity_id}`} to={`/vehicles/${r.vehicle_id}?tab=maintenance`} className="card flex flex-wrap items-center justify-between gap-3 transition hover:shadow-md">
                <div>
                  <div className="font-semibold text-navy">{veh.get(r.vehicle_id) ?? '—'} · {acts.get(r.activity_id) ?? '—'}</div>
                  <div className="text-sm text-muted">{t('lastDone')}: {fmtDate(r.performed_on)}</div>
                </div>
                <div className="text-right text-sm">
                  <div className="mb-1"><MaintBadge status={r.status} /></div>
                  <div className="text-muted"><MaintRemaining row={r} /></div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
