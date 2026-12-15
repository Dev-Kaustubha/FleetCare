import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Bell, Eye, History, Plus, Trash2, Wrench } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth'
import { useI18n, type TKey } from '../../i18n'
import { Field, Notice } from '../../components/AuthShell'
import Modal from '../../components/Modal'
import ConfirmDelete from '../../components/ConfirmDelete'
import { deleteMaintenanceRecord } from '../../lib/remove'
import { MaintBadge, MaintRemaining } from '../../components/MaintBadge'
import { MAX_FILE_MB, openFleetFile, uploadFleetFile } from '../../lib/files'
import { fmtDate } from '../../lib/docs'
import { sortActivities, todayLocal, type Activity, type MaintRecord, type MaintState, type MaintStatusRow } from '../../lib/maint'

type ModalState =
  | null
  | { kind: 'record'; activityId?: string }
  | { kind: 'history' | 'rule'; activity: Activity }

type Group = { key: MaintState | 'none'; title: TKey }
const groups: Group[] = [
  { key: 'overdue', title: 'groupOverdue' },
  { key: 'due_soon', title: 'groupSoon' },
  { key: 'ok', title: 'groupOk' },
  { key: 'none', title: 'groupNone' },
]

export default function MaintenanceTab({
  vehicleId, odometer, onChanged,
}: { vehicleId: string; odometer: number; onChanged: () => void }) {
  const { t } = useI18n()
  const [acts, setActs] = useState<Activity[] | null>(null)
  const [rows, setRows] = useState<Map<string, MaintStatusRow>>(new Map())
  const [modal, setModal] = useState<ModalState>(null)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [a, s] = await Promise.all([
      supabase.from('maintenance_activities').select('id, name, is_preset'),
      supabase.from('maintenance_status').select('*').eq('vehicle_id', vehicleId),
    ])
    setActs(sortActivities((a.data as Activity[]) ?? []))
    setRows(new Map(((s.data as MaintStatusRow[]) ?? []).map((r) => [r.activity_id, r])))
  }, [vehicleId])

  useEffect(() => { load() }, [load])

  function saved() { setModal(null); load(); onChanged() }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-navy">{t('maintenance')}</h2>
        <button className="btn gap-2" onClick={() => setModal({ kind: 'record' })}><Plus size={16} /> {t('recordMaintenance')}</button>
      </div>
      {msg && <Notice kind="error">{msg}</Notice>}

      {acts === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : (
        groups.map((g) => {
          const list = acts.filter((a) => (rows.get(a.id)?.status ?? 'none') === g.key)
          if (list.length === 0) return null
          return (
            <section key={g.key} className="mb-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t(g.title)} ({list.length})</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {list.map((a) => {
                  const r = rows.get(a.id)
                  return (
                    <div key={a.id} className="card">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-navy"><Wrench size={16} className="text-muted" /> {a.name}</div>
                        {r ? <MaintBadge status={r.status} /> : <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-semibold text-muted">{t('maintNoRecord')}</span>}
                      </div>
                      {r && (
                        <dl className="mt-3 space-y-1 text-sm">
                          <Line k={t('lastDone')} v={`${fmtDate(r.performed_on)}${r.odometer_km != null ? ` · ${r.odometer_km.toLocaleString('en-IN')} km` : ''}`} />
                          <Line k={t('nextDue')} v={`${fmtDate(r.next_due_date)}${r.next_due_km != null ? ` · ${r.next_due_km.toLocaleString('en-IN')} km` : ''}`} />
                          <Line k="" v={<span className={r.status === 'overdue' ? 'font-medium text-bad' : r.status === 'due_soon' ? 'font-medium text-warn' : 'text-muted'}><MaintRemaining row={r} /></span>} />
                        </dl>
                      )}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'record', activityId: a.id })}><Plus size={15} /> {t('recordShort')}</button>
                        {r && <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'history', activity: a })}><History size={15} /> {t('maintHistory')}</button>}
                        <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'rule', activity: a })}><Bell size={15} /> {t('reminders')}</button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })
      )}

      {modal?.kind === 'record' && acts && (
        <RecordModal vehicleId={vehicleId} acts={acts} odometer={odometer} activityId={modal.activityId} onClose={() => setModal(null)} onSaved={saved} />
      )}
      {modal?.kind === 'history' && (
        <HistoryModal vehicleId={vehicleId} activity={modal.activity} onClose={() => setModal(null)} onFail={() => setMsg(t('fileNotOpened'))} onChanged={load} />
      )}
      {modal?.kind === 'rule' && <RuleModal vehicleId={vehicleId} activity={modal.activity} onClose={() => setModal(null)} />}
    </div>
  )
}

function Line({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}

function RecordModal({
  vehicleId, acts, odometer, activityId, onClose, onSaved,
}: { vehicleId: string; acts: Activity[]; odometer: number; activityId?: string; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n()
  const { profile } = useAuth()
  const [actId, setActId] = useState(activityId ?? acts[0]?.id ?? '__new__')
  const [newAct, setNewAct] = useState('')
  const [f, setF] = useState({
    done: todayLocal(), odo: String(odometer || ''), nextDate: '', nextKm: '',
    qty: '', cost: '', provider: '', notes: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    const orgId = profile?.org_id
    if (!orgId) return setError(t('somethingWrong'))
    if (file && file.size > MAX_FILE_MB * 1024 * 1024) return setError(t('fileTooBig'))
    if (f.nextKm && Number(f.nextKm) <= Number(f.odo)) return setError(t('nextDueKmError'))
    if (f.nextDate && f.nextDate < f.done) return setError(t('nextDueDateError'))
    setBusy(true)
    setError('')
    try {
      let activityIdToUse = actId
      if (actId === '__new__') {
        const name = newAct.trim()
        const ins = await supabase.from('maintenance_activities').insert({ name }).select('id').single()
        if (ins.error) {
          if (ins.error.code !== '23505') throw ins.error
          const ex = await supabase.from('maintenance_activities').select('id').eq('name', name).single()
          if (ex.error) throw ex.error
          activityIdToUse = ex.data.id
        } else activityIdToUse = ins.data.id
      }
      const path = file ? await uploadFleetFile(orgId, 'receipts', file) : null
      const { error: e2 } = await supabase.from('maintenance_records').insert({
        vehicle_id: vehicleId,
        activity_id: activityIdToUse,
        performed_on: f.done,
        odometer_km: Number(f.odo),
        next_due_date: f.nextDate || null,
        next_due_km: f.nextKm ? Number(f.nextKm) : null,
        quantity: f.qty.trim() || null,
        cost: f.cost ? Number(f.cost) : null,
        provider: f.provider.trim() || null,
        notes: f.notes.trim() || null,
        receipt_path: path,
      })
      if (e2) throw e2
      onSaved()
    } catch {
      setError(t('somethingWrong'))
      setBusy(false)
    }
  }

  return (
    <Modal title={t('recordMaintenance')} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label={t('activity')}>
          <select className="input" value={actId} onChange={(e) => setActId(e.target.value)}>
            {acts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            <option value="__new__">+ {t('addCustomActivity')}</option>
          </select>
        </Field>
        {actId === '__new__' && (
          <Field label={t('customActivityName')}><input className="input" value={newAct} onChange={(e) => setNewAct(e.target.value)} required /></Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('performedOn')}><input className="input" type="date" value={f.done} onChange={set('done')} required /></Field>
          <Field label={t('odometerAtService')}><input className="input" type="number" min={0} value={f.odo} onChange={set('odo')} required /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('nextDueDate')}><input className="input" type="date" value={f.nextDate} onChange={set('nextDate')} /></Field>
          <Field label={t('nextDueKm')}><input className="input" type="number" min={0} value={f.nextKm} onChange={set('nextKm')} /></Field>
        </div>
        <p className="-mt-2 mb-4 text-xs text-muted">{t('maintNeedDue')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`${t('quantity')} (${t('optional')})`}><input className="input" value={f.qty} onChange={set('qty')} placeholder="5 L" /></Field>
          <Field label={`${t('cost')} (${t('optional')})`}><input className="input" type="number" min={0} step="0.01" value={f.cost} onChange={set('cost')} /></Field>
        </div>
        <Field label={`${t('provider')} (${t('optional')})`}><input className="input" value={f.provider} onChange={set('provider')} /></Field>
        <Field label={`${t('receipt')} (${t('optional')})`}>
          <input className="input" type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <span className="mt-1 block text-xs text-muted">{t('fileHint')}</span>
        </Field>
        <Field label={`${t('notes')} (${t('optional')})`}><textarea className="input" rows={2} value={f.notes} onChange={set('notes')} /></Field>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn" disabled={busy}>{t('save')}</button>
        </div>
      </form>
    </Modal>
  )
}

function HistoryModal({
  vehicleId, activity, onClose, onFail, onChanged,
}: { vehicleId: string; activity: Activity; onClose: () => void; onFail: () => void; onChanged: () => void }) {
  const { t } = useI18n()
  const [rows, setRows] = useState<MaintRecord[] | null>(null)
  const [del, setDel] = useState<MaintRecord | null>(null)

  useEffect(() => {
    supabase
      .from('maintenance_records')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .eq('activity_id', activity.id)
      .order('performed_on', { ascending: false })
      .then(({ data }) => setRows((data as MaintRecord[]) ?? []))
  }, [vehicleId, activity.id])

  async function view(path: string) {
    if (!(await openFleetFile(path))) onFail()
  }

  function deleted() {
    const left = (rows ?? []).filter((x) => x.id !== del?.id)
    setRows(left)
    setDel(null)
    onChanged()
    if (left.length === 0) onClose()
  }

  return (
    <>
    <Modal title={`${t('maintHistory')}: ${activity.name}`} onClose={onClose}>
      {rows === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">{t('noMaintHistory')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-lg border border-line p-3 text-sm">
              <div className="flex justify-between gap-2 font-medium">
                <span>{fmtDate(r.performed_on)}</span>
                <span>{r.odometer_km != null ? `${r.odometer_km.toLocaleString('en-IN')} km` : ''}</span>
              </div>
              <div className="mt-1 text-muted">
                {t('nextDue')}: {fmtDate(r.next_due_date)}{r.next_due_km != null ? ` · ${r.next_due_km.toLocaleString('en-IN')} km` : ''}
              </div>
              {(r.quantity || r.cost != null || r.provider) && (
                <div className="mt-1 text-muted">
                  {[r.quantity, r.cost != null ? `₹${r.cost}` : null, r.provider].filter(Boolean).join(' · ')}
                </div>
              )}
              {r.notes && <div className="mt-1">{r.notes}</div>}
              <div className="mt-2 flex items-center justify-between gap-3">
                {r.receipt_path ? (
                  <button className="inline-flex items-center gap-1.5 font-medium text-brand" onClick={() => view(r.receipt_path!)}><Eye size={14} /> {t('receipt')}</button>
                ) : <span />}
                <button className="inline-flex items-center gap-1.5 font-medium text-bad" onClick={() => setDel(r)}><Trash2 size={14} /> {t('delete')}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end"><button className="btn-ghost" onClick={onClose}>{t('close')}</button></div>
    </Modal>
    {del && (
      <ConfirmDelete title={t('deleteMaintTitle')} body={t('deleteMaintBody')} name={`${activity.name} · ${fmtDate(del.performed_on)}`} onConfirm={() => deleteMaintenanceRecord(del.id)} onClose={() => setDel(null)} onDone={deleted} />
    )}
    </>
  )
}

type Rule = { id: string; days_before: number | null; km_before: number | null; enabled: boolean }

function RuleModal({ vehicleId, activity, onClose }: { vehicleId: string; activity: Activity; onClose: () => void }) {
  const { t } = useI18n()
  const [loaded, setLoaded] = useState(false)
  const [rule, setRule] = useState<Rule | null>(null)
  const [days, setDays] = useState('15')
  const [km, setKm] = useState('500')
  const [enabled, setEnabled] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('maintenance_reminder_rules')
      .select('id, days_before, km_before, enabled')
      .eq('vehicle_id', vehicleId)
      .eq('activity_id', activity.id)
      .limit(1)
      .then(({ data }) => {
        const r = ((data as Rule[]) ?? [])[0] ?? null
        if (r) {
          setRule(r)
          setDays(r.days_before != null ? String(r.days_before) : '')
          setKm(r.km_before != null ? String(r.km_before) : '')
          setEnabled(r.enabled)
        }
        setLoaded(true)
      })
  }, [vehicleId, activity.id])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!days.trim() && !km.trim()) return setError(t('enterDaysOrKm'))
    setBusy(true)
    setError('')
    const values = {
      days_before: days.trim() ? Number(days) : null,
      km_before: km.trim() ? Number(km) : null,
      enabled,
    }
    const res = rule
      ? await supabase.from('maintenance_reminder_rules').update(values).eq('id', rule.id)
      : await supabase.from('maintenance_reminder_rules').insert({ vehicle_id: vehicleId, activity_id: activity.id, ...values })
    if (res.error) {
      setError(t('somethingWrong'))
      setBusy(false)
      return
    }
    onClose()
  }

  return (
    <Modal title={`${t('reminders')}: ${activity.name}`} onClose={onClose}>
      {!loaded ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : (
        <form onSubmit={submit}>
          {error && <Notice kind="error">{error}</Notice>}
          <p className="mb-4 text-sm text-muted">{t('remindHint')}</p>
          <Field label={t('remindByDate')}><input className="input" type="number" min={0} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          <Field label={t('remindByKm')}><input className="input" type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)} /></Field>
          <label className="mb-5 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> {t('ruleOn')}
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button>
            <button className="btn" disabled={busy}>{t('save')}</button>
          </div>
        </form>
      )}
    </Modal>
  )
}
