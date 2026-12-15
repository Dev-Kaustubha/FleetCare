import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useI18n, type TKey } from '../i18n'
import Switch from '../components/Switch'
import { StatusBadge, DaysText } from '../components/StatusBadge'
import { MaintBadge, MaintRemaining } from '../components/MaintBadge'
import { Notice } from '../components/AuthShell'
import { fmtDate, type DocRow } from '../lib/docs'
import type { MaintStatusRow } from '../lib/maint'

type DocRem = { id: string; document_id: string; days_before: number; enabled: boolean }
type Rule = { id: string; vehicle_id: string; activity_id: string; days_before: number | null; km_before: number | null; enabled: boolean }
type Doc = DocRow & { is_active?: boolean }
type Filter = 'all' | 'on' | 'off'

// Every reminder of the business in one place, with an on/off switch.
// Adding or changing the days / KM is done on the vehicle page.
export default function Reminders() {
  const { t } = useI18n()
  const [docRems, setDocRems] = useState<DocRem[] | null>(null)
  const [rules, setRules] = useState<Rule[]>([])
  const [docs, setDocs] = useState<Map<string, Doc>>(new Map())
  const [veh, setVeh] = useState<Map<string, string>>(new Map())
  const [acts, setActs] = useState<Map<string, string>>(new Map())
  const [status, setStatus] = useState<Map<string, MaintStatusRow>>(new Map())
  const [filter, setFilter] = useState<Filter>('all')
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      const [dr, mr, d, v, a, s] = await Promise.all([
        supabase.from('document_reminders').select('id, document_id, days_before, enabled'),
        supabase.from('maintenance_reminder_rules').select('id, vehicle_id, activity_id, days_before, km_before, enabled'),
        supabase.from('documents_with_status').select('*'),
        supabase.from('vehicles').select('id, registration_number'),
        supabase.from('maintenance_activities').select('id, name'),
        supabase.from('maintenance_status').select('*'),
      ])
      setDocs(new Map(((d.data as Doc[]) ?? []).filter((x) => x.is_active !== false).map((x) => [x.id, x])))
      setVeh(new Map(((v.data as { id: string; registration_number: string }[]) ?? []).map((x) => [x.id, x.registration_number])))
      setActs(new Map(((a.data as { id: string; name: string }[]) ?? []).map((x) => [x.id, x.name])))
      setStatus(new Map(((s.data as MaintStatusRow[]) ?? []).map((x) => [`${x.vehicle_id}|${x.activity_id}`, x])))
      setRules((mr.data as Rule[]) ?? [])
      setDocRems((dr.data as DocRem[]) ?? [])
    })()
  }, [])

  async function toggleDoc(r: DocRem, on: boolean) {
    setDocRems((list) => (list ?? []).map((x) => (x.id === r.id ? { ...x, enabled: on } : x)))
    const { error: e } = await supabase.from('document_reminders').update({ enabled: on }).eq('id', r.id)
    if (e) {
      setError(t('somethingWrong'))
      setDocRems((list) => (list ?? []).map((x) => (x.id === r.id ? { ...x, enabled: !on } : x)))
    } else setError('')
  }
  async function toggleRule(r: Rule, on: boolean) {
    setRules((list) => list.map((x) => (x.id === r.id ? { ...x, enabled: on } : x)))
    const { error: e } = await supabase.from('maintenance_reminder_rules').update({ enabled: on }).eq('id', r.id)
    if (e) {
      setError(t('somethingWrong'))
      setRules((list) => list.map((x) => (x.id === r.id ? { ...x, enabled: !on } : x)))
    } else setError('')
  }

  const keep = (enabled: boolean) => filter === 'all' || (filter === 'on' ? enabled : !enabled)

  // Document reminders, grouped by document; most urgent document first.
  const docGroups = useMemo(() => {
    const by = new Map<string, DocRem[]>()
    for (const r of docRems ?? []) if (docs.has(r.document_id) && keep(r.enabled)) by.set(r.document_id, [...(by.get(r.document_id) ?? []), r])
    return [...by.entries()]
      .map(([id, list]) => ({ doc: docs.get(id)!, list: list.sort((a, b) => b.days_before - a.days_before) }))
      .sort((a, b) => (a.doc.days_remaining ?? 99999) - (b.doc.days_remaining ?? 99999))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docRems, docs, filter])

  const ruleRows = useMemo(
    () =>
      rules
        .filter((r) => keep(r.enabled))
        .map((r) => ({ r, s: status.get(`${r.vehicle_id}|${r.activity_id}`) }))
        .sort((a, b) => (a.s?.days_remaining ?? 99999) - (b.s?.days_remaining ?? 99999)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rules, status, filter],
  )

  const all = [...(docRems ?? []).filter((r) => docs.has(r.document_id)), ...rules]
  const counts = { all: all.length, on: all.filter((x) => x.enabled).length, off: all.filter((x) => !x.enabled).length }
  const opts: { v: Filter; label: TKey }[] = [
    { v: 'all', label: 'filterAll' },
    { v: 'on', label: 'on' },
    { v: 'off', label: 'remOff' },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-2 h-page">{t('reminders')}</h1>
      <p className="mb-5 max-w-3xl text-sm text-muted">{t('remPageHint')}</p>
      {error && <Notice kind="error">{error}</Notice>}
      {docRems === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : counts.all === 0 ? (
        <div className="card py-12 text-center text-sm text-muted">{t('remNone')}</div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {opts.map((o) => (
              <button
                key={o.v}
                onClick={() => setFilter(o.v)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  filter === o.v ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-chip'
                }`}
              >
                {t(o.label)} ({counts[o.v]})
              </button>
            ))}
          </div>

          {docGroups.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-semibold leading-7 text-navy">{t('remDocs')}</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                {docGroups.map(({ doc, list }) => (
                  <div key={doc.id} className="card">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-navy">{doc.name} · <span className="mono text-[13px]">{veh.get(doc.vehicle_id) ?? '—'}</span></div>
                        <div className="text-sm text-muted">{t('remExpiresOn')}: {fmtDate(doc.expiry_date)} · <DaysText doc={doc} /></div>
                      </div>
                      <StatusBadge status={doc.status} />
                    </div>
                    <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                      {list.map((r) => (
                        <li key={r.id} className="flex items-center justify-between px-3 py-2 text-sm">
                          <span className="font-medium">{r.days_before} {t('daysBefore')}</span>
                          <Switch checked={r.enabled} onChange={(v) => toggleDoc(r, v)} label={t('remSwitchLabel')} />
                        </li>
                      ))}
                    </ul>
                    <Link to={`/vehicles/${doc.vehicle_id}`} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">{t('remOpenVehicle')}</Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {ruleRows.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-semibold leading-7 text-navy">{t('remMaint')}</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                {ruleRows.map(({ r, s }) => {
                  const parts: string[] = []
                  if (r.days_before != null) parts.push(`${r.days_before} ${t('daysBefore')}`)
                  if (r.km_before != null) parts.push(`${r.km_before.toLocaleString('en-IN')} ${t('remKmBefore')}`)
                  return (
                    <div key={r.id} className="card">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-navy">{acts.get(r.activity_id) ?? '—'} · <span className="mono text-[13px]">{veh.get(r.vehicle_id) ?? '—'}</span></div>
                          <div className="mt-0.5 text-sm font-medium">{parts.join(' · ')}</div>
                          {s && <div className="mt-1 text-sm text-muted"><MaintRemaining row={s} /></div>}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Switch checked={r.enabled} onChange={(v) => toggleRule(r, v)} label={t('remSwitchLabel')} />
                          {s && <MaintBadge status={s.status} />}
                        </div>
                      </div>
                      <Link to={`/vehicles/${r.vehicle_id}?tab=maintenance`} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">{t('remOpenVehicle')}</Link>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
