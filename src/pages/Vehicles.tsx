import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Truck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import { Field, Notice } from '../components/AuthShell'

type Vehicle = {
  id: string
  registration_number: string
  chassis_number: string | null
  manufacturer: string | null
  model: string | null
  vehicle_type: string | null
  current_odometer_km: number
  status: 'active' | 'inactive' | 'archived'
}

export default function Vehicles() {
  const { t } = useI18n()
  const [rows, setRows] = useState<Vehicle[] | null>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('vehicles')
      .select('id, registration_number, chassis_number, manufacturer, model, vehicle_type, current_odometer_km, status')
      .neq('status', 'archived')
      .order('registration_number')
    setRows((data as Vehicle[]) ?? [])
  }, [])

  useEffect(() => { load() }, [load])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, '')
    if (!q || !rows) return rows
    return rows.filter(
      (v) =>
        v.registration_number.toLowerCase().includes(q) ||
        (v.chassis_number ?? '').toLowerCase().replace(/\s+/g, '').includes(q),
    )
  }, [rows, query])

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="h-page">{t('vehicles')}</h1>
        <button className="btn gap-2" onClick={() => setOpen(true)}><Plus size={16} /> {t('addVehicle')}</button>
      </div>

      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-9" placeholder={t('searchVehicles')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {rows === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-14 text-center">
          <Truck size={36} className="text-muted" />
          <h2 className="text-xl font-semibold leading-7 text-navy">{t('noVehicles')}</h2>
          <p className="max-w-sm text-sm text-muted">{t('noVehiclesHint')}</p>
          <button className="btn gap-2" onClick={() => setOpen(true)}><Plus size={16} /> {t('addVehicle')}</button>
        </div>
      ) : shown && shown.length === 0 ? (
        <p className="text-sm text-muted">{t('noMatches')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown?.map((v) => (
            <Link key={v.id} to={`/vehicles/${v.id}`} className="card block transition-shadow duration-[120ms] hover:border-brand/40 hover:shadow-lift">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-tint p-2 text-brand"><Truck size={20} /></div>
                  <div>
                    <div className="mono text-base text-navy">{v.registration_number}</div>
                    <div className="text-sm text-muted">{[v.manufacturer, v.model].filter(Boolean).join(' ') || '—'}</div>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.status === 'active' ? 'bg-ok-soft text-ok-ink' : 'bg-chip text-muted'}`}>
                  {v.status === 'active' ? t('active') : t('inactive')}
                </span>
              </div>
              <dl className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">{t('chassisNo')}</dt><dd className="mono truncate text-[13px]">{v.chassis_number || '—'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">{t('odometer')}</dt><dd className="mono text-[13px]">{v.current_odometer_km.toLocaleString('en-IN')} KM</dd></div>
              </dl>
            </Link>
          ))}
        </div>
      )}

      {open && <AddVehicleModal onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load() }} />}
    </div>
  )
}

function AddVehicleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n()
  const [f, setF] = useState({ reg: '', chassis: '', maker: '', model: '', type: '', year: '', odo: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.from('vehicles').insert({
      registration_number: f.reg.toUpperCase().replace(/\s+/g, ''),
      chassis_number: f.chassis.trim() || null,
      manufacturer: f.maker.trim() || null,
      model: f.model.trim() || null,
      vehicle_type: f.type.trim() || null,
      manufacturing_year: f.year ? Number(f.year) : null,
      current_odometer_km: f.odo ? Number(f.odo) : 0,
    })
    if (error) {
      setError(error.code === '23505' ? t('duplicateReg') : t('somethingWrong'))
      setBusy(false)
      return
    }
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-navy/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-xl bg-white p-6 shadow-modal sm:rounded-xl"
      >
        <h2 className="mb-4 text-lg font-semibold text-navy">{t('addVehicle')}</h2>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label={t('regNo')}><input className="input" value={f.reg} onChange={set('reg')} placeholder="RJ19GB1234" required /></Field>
        <Field label={`${t('chassisNo')} (${t('optional')})`}><input className="input" value={f.chassis} onChange={set('chassis')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('manufacturer')}><input className="input" value={f.maker} onChange={set('maker')} placeholder="Tata" /></Field>
          <Field label={t('model')}><input className="input" value={f.model} onChange={set('model')} /></Field>
        </div>
        <Field label={t('vehicleType')}><input className="input" value={f.type} onChange={set('type')} placeholder="Heavy commercial" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('year')}><input className="input" type="number" min={1980} max={2100} value={f.year} onChange={set('year')} /></Field>
          <Field label={t('odometer')}><input className="input" type="number" min={0} value={f.odo} onChange={set('odo')} /></Field>
        </div>
        <div className="mt-2 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn" disabled={busy}>{t('save')}</button>
        </div>
      </form>
    </div>
  )
}
