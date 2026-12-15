import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n, type TKey } from '../i18n'
import { StatusBadge, StatusFilter, DaysText } from '../components/StatusBadge'
import { downloadCsv } from '../lib/csv'
import { fmtDate, type DocRow, type DocStatus } from '../lib/docs'
import type { MaintStatusRow } from '../lib/maint'

type Doc = DocRow & { is_active?: boolean }
type Rec = { id: string; vehicle_id: string; activity_id: string; performed_on: string; odometer_km: number | null; next_due_date: string | null; cost: number | string | null; provider: string | null }
type Veh = Map<string, string>

const money = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
const isoDaysAgo = (n: number) => new Date(Date.now() - n * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const statusKey: Record<DocStatus, TKey> = { valid: 'statusValid', expiring_soon: 'statusExpiring', expired: 'statusExpired' }

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card !p-4">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold text-navy">{value}</div>
    </div>
  )
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-chip text-xs font-semibold text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}

export default function Reports() {
  const { t } = useI18n()
  const [tab, setTab] = useState<'docs' | 'maint'>('docs')
  const [veh, setVeh] = useState<Veh>(new Map())

  useEffect(() => {
    supabase.from('vehicles').select('id, registration_number').then(({ data }) =>
      setVeh(new Map(((data as { id: string; registration_number: string }[]) ?? []).map((x) => [x.id, x.registration_number]))),
    )
  }, [])

  const tabs: { key: 'docs' | 'maint'; label: TKey }[] = [{ key: 'docs', label: 'documents' }, { key: 'maint', label: 'maintenance' }]
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-5 h-page">{t('reports')}</h1>
      <div className="mb-5 flex border-b border-line" role="tablist">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px flex-1 border-b-2 px-4 py-3 text-sm font-semibold transition-colors duration-[120ms] sm:flex-none ${
              tab === key ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {tab === 'docs' ? <DocsReport veh={veh} /> : <MaintReport veh={veh} />}
    </div>
  )
}

function DocsReport({ veh }: { veh: Veh }) {
  const { t } = useI18n()
  const [docs, setDocs] = useState<Doc[] | null>(null)
  const [filter, setFilter] = useState<'all' | DocStatus>('all')

  useEffect(() => {
    supabase.from('documents_with_status').select('*').then(({ data }) => {
      const list = ((data as Doc[]) ?? []).filter((d) => d.is_active !== false)
      setDocs(list.sort((a, b) => (a.days_remaining ?? 99999) - (b.days_remaining ?? 99999)))
    })
  }, [])

  const counts = useMemo(() => {
    const all = docs ?? []
    return {
      all: all.length,
      valid: all.filter((d) => d.status === 'valid').length,
      expiring_soon: all.filter((d) => d.status === 'expiring_soon').length,
      expired: all.filter((d) => d.status === 'expired').length,
    }
  }, [docs])
  const shown = (docs ?? []).filter((d) => filter === 'all' || d.status === filter)

  function exportCsv() {
    downloadCsv('fleetcare-documents.csv', [
      [t('repColVehicle'), t('repColDoc'), t('repColNumber'), t('repColExpiry'), t('repColDays'), t('repColStatus')],
      ...shown.map((d) => [veh.get(d.vehicle_id) ?? '', d.name, d.document_number, d.expiry_date, d.days_remaining, t(statusKey[d.status])]),
    ])
  }

  if (docs === null) return <p className="text-sm text-muted">{t('loading')}</p>
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label={t('filterAll')} value={counts.all} />
        <Tile label={t('statusValid')} value={counts.valid} />
        <Tile label={t('statusExpiring')} value={counts.expiring_soon} />
        <Tile label={t('statusExpired')} value={counts.expired} />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <StatusFilter value={filter} onChange={setFilter} counts={counts} />
        <button className="btn-ghost gap-1.5" onClick={exportCsv} disabled={shown.length === 0}><Download size={16} /> {t('repDownload')}</button>
      </div>
      {shown.length === 0 ? (
        <div className="card py-10 text-center text-sm text-muted">{t('repNothing')}</div>
      ) : (
        <Table head={[t('repColVehicle'), t('repColDoc'), t('repColNumber'), t('repColExpiry'), t('repColStatus')]}>
          {shown.map((d) => (
            <tr key={d.id}>
              <td className="mono px-4 py-3 text-[13px]">{veh.get(d.vehicle_id) ?? '—'}</td>
              <td className="px-4 py-3 font-medium">{d.name}</td>
              <td className="mono px-4 py-3 text-[13px] text-muted">{d.document_number || '—'}</td>
              <td className="px-4 py-3">{fmtDate(d.expiry_date)}<div className="text-xs text-muted"><DaysText doc={d} /></div></td>
              <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  )
}

function MaintReport({ veh }: { veh: Veh }) {
  const { t } = useI18n()
  const [days, setDays] = useState(30)
  const [recs, setRecs] = useState<Rec[] | null>(null)
  const [acts, setActs] = useState<Map<string, string>>(new Map())
  const [overdue, setOverdue] = useState(0)

  useEffect(() => {
    supabase.from('maintenance_activities').select('id, name').then(({ data }) =>
      setActs(new Map(((data as { id: string; name: string }[]) ?? []).map((x) => [x.id, x.name]))),
    )
    supabase.from('maintenance_status').select('status').then(({ data }) =>
      setOverdue(((data as Pick<MaintStatusRow, 'status'>[]) ?? []).filter((x) => x.status === 'overdue').length),
    )
  }, [])
  useEffect(() => {
    setRecs(null)
    supabase
      .from('maintenance_records')
      .select('id, vehicle_id, activity_id, performed_on, odometer_km, next_due_date, cost, provider')
      .gte('performed_on', isoDaysAgo(days))
      .order('performed_on', { ascending: false })
      .then(({ data }) => setRecs((data as Rec[]) ?? []))
  }, [days])

  const total = (recs ?? []).reduce((s, r) => s + (Number(r.cost) || 0), 0)
  const byVehicle = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of recs ?? []) m.set(r.vehicle_id, (m.get(r.vehicle_id) ?? 0) + (Number(r.cost) || 0))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [recs])

  function exportCsv() {
    downloadCsv('fleetcare-maintenance.csv', [
      [t('repColDate'), t('repColVehicle'), t('repColActivity'), t('odometer'), t('repColCost'), t('repColProvider'), t('repColNext')],
      ...(recs ?? []).map((r) => [r.performed_on, veh.get(r.vehicle_id) ?? '', acts.get(r.activity_id) ?? '', r.odometer_km, r.cost, r.provider, r.next_due_date]),
    ])
  }

  const periods = [{ d: 30, label: 'rep30' as TKey }, { d: 90, label: 'rep90' as TKey }, { d: 365, label: 'rep365' as TKey }]
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('repPeriod')}>
          {periods.map((p) => (
            <button
              key={p.d}
              onClick={() => setDays(p.d)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${days === p.d ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-chip'}`}
            >
              {t(p.label)}
            </button>
          ))}
        </div>
        <button className="btn-ghost gap-1.5" onClick={exportCsv} disabled={!recs || recs.length === 0}><Download size={16} /> {t('repDownload')}</button>
      </div>

      {recs === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3">
            <Tile label={t('repRecords')} value={recs.length} />
            <Tile label={t('repTotalCost')} value={`₹${money(total)}`} />
            <Tile label={t('repOverdueNow')} value={overdue} />
          </div>
          {recs.length === 0 ? (
            <div className="card py-10 text-center text-sm text-muted">{t('repNothing')}</div>
          ) : (
            <>
              {total > 0 && (
                <div className="card mb-5">
                  <h2 className="mb-3 text-xl font-semibold leading-7 text-navy">{t('repByVehicle')}</h2>
                  <ul className="space-y-2">
                    {byVehicle.map(([id, sum]) => (
                      <li key={id} className="flex items-center gap-3 text-sm">
                        <span className="mono w-32 shrink-0 text-[13px]">{veh.get(id) ?? '—'}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-chip"><span className="block h-full rounded-full bg-brand" style={{ width: `${(sum / byVehicle[0][1]) * 100}%` }} /></span>
                        <span className="w-24 shrink-0 text-right font-semibold">₹{money(sum)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Table head={[t('repColDate'), t('repColVehicle'), t('repColActivity'), t('repColCost'), t('repColProvider')]}>
                {recs.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">{fmtDate(r.performed_on)}</td>
                    <td className="mono px-4 py-3 text-[13px]">{veh.get(r.vehicle_id) ?? '—'}</td>
                    <td className="px-4 py-3 font-medium">{acts.get(r.activity_id) ?? '—'}</td>
                    <td className="px-4 py-3">{r.cost != null ? money(Number(r.cost)) : '—'}</td>
                    <td className="px-4 py-3 text-muted">{r.provider || '—'}</td>
                  </tr>
                ))}
              </Table>
            </>
          )}
        </>
      )}
    </>
  )
}
