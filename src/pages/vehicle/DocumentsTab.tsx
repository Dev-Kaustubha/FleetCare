import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Bell, Eye, FileText, History, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth'
import { useI18n } from '../../i18n'
import { Field, Notice } from '../../components/AuthShell'
import Modal from '../../components/Modal'
import ConfirmDelete from '../../components/ConfirmDelete'
import { deleteDocument } from '../../lib/remove'
import { DaysText, StatusBadge, StatusFilter } from '../../components/StatusBadge'
import { MAX_FILE_MB, openFleetFile, uploadFleetFile } from '../../lib/files'
import { fmtDate, sortCategories, type Category, type DocRow, type DocStatus } from '../../lib/docs'

type ModalState = null | { kind: 'add' } | { kind: 'renew' | 'history' | 'reminders' | 'delete'; doc: DocRow }

export default function DocumentsTab({ vehicleId }: { vehicleId: string }) {
  const { t } = useI18n()
  const [docs, setDocs] = useState<DocRow[] | null>(null)
  const [cats, setCats] = useState<Category[]>([])
  const [filter, setFilter] = useState<'all' | DocStatus>('all')
  const [modal, setModal] = useState<ModalState>(null)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [d, c] = await Promise.all([
      supabase.from('documents_with_status').select('*').eq('vehicle_id', vehicleId).eq('is_active', true).order('expiry_date'),
      supabase.from('document_categories').select('id, name, is_preset'),
    ])
    setDocs((d.data as DocRow[]) ?? [])
    setCats(sortCategories((c.data as Category[]) ?? []))
  }, [vehicleId])

  useEffect(() => { load() }, [load])

  const catName = useMemo(() => new Map(cats.map((c) => [c.id, c.name])), [cats])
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

  async function view(path: string) {
    const ok = await openFleetFile(path)
    setMsg(ok ? '' : t('fileNotOpened'))
  }
  function done() { setModal(null); load() }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-navy">{t('documents')}</h2>
        <button className="btn gap-2" onClick={() => setModal({ kind: 'add' })}><Plus size={16} /> {t('addDocument')}</button>
      </div>
      {msg && <Notice kind="error">{msg}</Notice>}

      {docs === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : docs.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-12 text-center">
          <FileText size={34} className="text-muted" />
          <h3 className="text-lg font-semibold text-navy">{t('noDocs')}</h3>
          <p className="max-w-sm text-sm text-muted">{t('noDocsHint')}</p>
          <button className="btn gap-2" onClick={() => setModal({ kind: 'add' })}><Plus size={16} /> {t('addDocument')}</button>
        </div>
      ) : (
        <>
          <StatusFilter value={filter} onChange={setFilter} counts={counts} />
          <div className="grid gap-4 md:grid-cols-2">
            {shown.map((d) => (
              <div key={d.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-navy">{(d.category_id && catName.get(d.category_id)) || d.name}</div>
                    {d.name && d.category_id && catName.get(d.category_id) !== d.name && (
                      <div className="text-sm text-muted">{d.name}</div>
                    )}
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <dl className="mt-3 space-y-1 text-sm">
                  <Row k={t('docNumber')} v={d.document_number || '—'} />
                  <Row k={t('issuingAuthority')} v={d.issuing_authority || '—'} />
                  <Row k={t('expiryDate')} v={`${fmtDate(d.expiry_date)}`} />
                  <Row k="" v={<span className={d.status === 'expired' ? 'font-medium text-bad' : d.status === 'expiring_soon' ? 'font-medium text-warn' : 'text-muted'}><DaysText doc={d} /></span>} />
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {d.file_path && (
                    <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => view(d.file_path!)}><Eye size={15} /> {t('viewFile')}</button>
                  )}
                  <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'renew', doc: d })}><RefreshCw size={15} /> {t('renew')}</button>
                  <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'history', doc: d })}><History size={15} /> {t('renewalHistory')}</button>
                  <button className="btn-ghost gap-1.5 !px-3 !py-2" onClick={() => setModal({ kind: 'reminders', doc: d })}><Bell size={15} /> {t('reminders')}</button>
                  <button className="btn-ghost gap-1.5 !px-3 !py-2 text-bad" onClick={() => setModal({ kind: 'delete', doc: d })}><Trash2 size={15} /> {t('delete')}</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {modal?.kind === 'add' && <AddDocumentModal vehicleId={vehicleId} cats={cats} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.kind === 'renew' && <RenewModal doc={modal.doc} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.kind === 'history' && <HistoryModal doc={modal.doc} onClose={() => setModal(null)} onView={view} />}
      {modal?.kind === 'reminders' && <RemindersModal doc={modal.doc} onClose={() => setModal(null)} />}
      {modal?.kind === 'delete' && (
        <ConfirmDelete title={t('deleteDocTitle')} body={t('deleteDocBody')} name={modal.doc.name} onConfirm={() => deleteDocument(modal.doc.id)} onClose={() => setModal(null)} onDone={done} />
      )}
    </div>
  )
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}

function checkFile(file: File | null, t: ReturnType<typeof useI18n>['t']): string {
  if (file && file.size > MAX_FILE_MB * 1024 * 1024) return t('fileTooBig')
  return ''
}

function AddDocumentModal({
  vehicleId, cats, onClose, onSaved,
}: { vehicleId: string; cats: Category[]; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n()
  const { profile } = useAuth()
  const [catId, setCatId] = useState(cats[0]?.id ?? '__new__')
  const [newCat, setNewCat] = useState('')
  const [f, setF] = useState({ name: '', number: '', authority: '', issue: '', expiry: '', notes: '' })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    const orgId = profile?.org_id
    const fileErr = checkFile(file, t)
    if (!orgId) return setError(t('somethingWrong'))
    if (fileErr) return setError(fileErr)
    setBusy(true)
    setError('')
    try {
      // 1. category (preset or custom)
      let categoryId = catId
      let categoryName = cats.find((c) => c.id === catId)?.name ?? ''
      if (catId === '__new__') {
        categoryName = newCat.trim()
        const ins = await supabase.from('document_categories').insert({ name: categoryName }).select('id').single()
        if (ins.error) {
          if (ins.error.code !== '23505') throw ins.error
          const ex = await supabase.from('document_categories').select('id').eq('name', categoryName).single()
          if (ex.error) throw ex.error
          categoryId = ex.data.id
        } else categoryId = ins.data.id
      }
      // 2. file
      const path = file ? await uploadFleetFile(orgId, 'documents', file) : null
      // 3. document (default reminders are added by the database)
      const { error: e2 } = await supabase.from('documents').insert({
        vehicle_id: vehicleId,
        category_id: categoryId,
        name: f.name.trim() || categoryName,
        document_number: f.number.trim() || null,
        issuing_authority: f.authority.trim() || null,
        issue_date: f.issue || null,
        expiry_date: f.expiry,
        file_path: path,
        notes: f.notes.trim() || null,
      })
      if (e2) throw e2
      onSaved()
    } catch {
      setError(t('somethingWrong'))
      setBusy(false)
    }
  }

  return (
    <Modal title={t('addDocument')} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label={t('docCategory')}>
          <select className="input" value={catId} onChange={(e) => setCatId(e.target.value)}>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="__new__">+ {t('addCustomCategory')}</option>
          </select>
        </Field>
        {catId === '__new__' && (
          <Field label={t('customCategoryName')}><input className="input" value={newCat} onChange={(e) => setNewCat(e.target.value)} required /></Field>
        )}
        <Field label={`${t('docName')} (${t('optional')})`}><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('docNumber')}><input className="input" value={f.number} onChange={set('number')} /></Field>
          <Field label={t('issuingAuthority')}><input className="input" value={f.authority} onChange={set('authority')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('issueDate')}><input className="input" type="date" value={f.issue} onChange={set('issue')} /></Field>
          <Field label={t('expiryDate')}><input className="input" type="date" value={f.expiry} onChange={set('expiry')} required /></Field>
        </div>
        <Field label={`${t('uploadFile')} (${t('optional')})`}>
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

function RenewModal({ doc, onClose, onSaved }: { doc: DocRow; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n()
  const { profile } = useAuth()
  const [f, setF] = useState({ number: doc.document_number ?? '', issue: '', expiry: '' })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    const orgId = profile?.org_id
    const fileErr = checkFile(file, t)
    if (!orgId) return setError(t('somethingWrong'))
    if (fileErr) return setError(fileErr)
    setBusy(true)
    setError('')
    try {
      const path = file ? await uploadFleetFile(orgId, 'documents', file) : null
      const { error: e1 } = await supabase.rpc('renew_document', {
        p_old_id: doc.id,
        p_document_number: f.number.trim() || null,
        p_issue_date: f.issue || null,
        p_expiry_date: f.expiry,
        p_file_path: path,
      })
      if (e1) throw e1
      onSaved()
    } catch {
      setError(t('somethingWrong'))
      setBusy(false)
    }
  }

  return (
    <Modal title={`${t('renewDocument')}: ${doc.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        <p className="mb-4 text-sm text-muted">{t('renewHint')}</p>
        <Field label={t('docNumber')}><input className="input" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('issueDate')}><input className="input" type="date" value={f.issue} onChange={(e) => setF({ ...f, issue: e.target.value })} /></Field>
          <Field label={t('newExpiryDate')}><input className="input" type="date" value={f.expiry} onChange={(e) => setF({ ...f, expiry: e.target.value })} required /></Field>
        </div>
        <Field label={`${t('uploadFile')} (${t('optional')})`}>
          <input className="input" type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <span className="mt-1 block text-xs text-muted">{t('fileHint')}</span>
        </Field>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn" disabled={busy}>{t('renew')}</button>
        </div>
      </form>
    </Modal>
  )
}

type HistRow = {
  id?: string
  document_number?: string | null
  issue_date?: string | null
  expiry_date?: string | null
  file_path?: string | null
  is_active?: boolean
}

function HistoryModal({ doc, onClose, onView }: { doc: DocRow; onClose: () => void; onView: (p: string) => void }) {
  const { t } = useI18n()
  const [rows, setRows] = useState<HistRow[] | null>(null)

  useEffect(() => {
    supabase.rpc('document_history', { p_doc_id: doc.id }).then(({ data }) => setRows((data as HistRow[]) ?? []))
  }, [doc.id])

  return (
    <Modal title={`${t('renewalHistory')}: ${doc.name}`} onClose={onClose}>
      {rows === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">{t('noHistory')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r, i) => (
            <li key={r.id ?? i} className="rounded-lg border border-line p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{r.document_number || '—'}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.is_active ? 'bg-ok-soft text-ok-ink' : 'bg-chip text-muted'}`}>
                  {r.is_active ? t('currentRecord') : t('previousRecord')}
                </span>
              </div>
              <div className="mt-1 text-muted">{fmtDate(r.issue_date)} → {fmtDate(r.expiry_date)}</div>
              {r.file_path && (
                <button className="mt-2 inline-flex items-center gap-1.5 font-medium text-brand" onClick={() => onView(r.file_path!)}><Eye size={14} /> {t('viewFile')}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end"><button className="btn-ghost" onClick={onClose}>{t('close')}</button></div>
    </Modal>
  )
}

type Reminder = { id: string; days_before: number; enabled: boolean }

function RemindersModal({ doc, onClose }: { doc: DocRow; onClose: () => void }) {
  const { t } = useI18n()
  const [rows, setRows] = useState<Reminder[] | null>(null)
  const [days, setDays] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('document_reminders').select('id, days_before, enabled').eq('document_id', doc.id).order('days_before', { ascending: false })
    setRows((data as Reminder[]) ?? [])
  }, [doc.id])
  useEffect(() => { load() }, [load])

  async function toggle(r: Reminder) {
    const { error: e } = await supabase.from('document_reminders').update({ enabled: !r.enabled }).eq('id', r.id)
    setError(e ? t('somethingWrong') : '')
    load()
  }
  async function add(e: FormEvent) {
    e.preventDefault()
    const n = Number(days)
    if (!Number.isInteger(n) || n < 0) return
    const { error: e1 } = await supabase.from('document_reminders').insert({ document_id: doc.id, days_before: n })
    setError(e1 ? (e1.code === '23505' ? t('reminderExists') : t('somethingWrong')) : '')
    if (!e1) setDays('')
    load()
  }

  return (
    <Modal title={`${t('reminders')}: ${doc.name}`} onClose={onClose}>
      {error && <Notice kind="error">{error}</Notice>}
      <p className="mb-3 text-sm text-muted">{t('remindDaysBefore')}</p>
      {rows === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : (
        <ul className="mb-4 space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
              <span className="font-medium">{r.days_before} {t('daysBefore')}</span>
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" checked={r.enabled} onChange={() => toggle(r)} /> {t('on')}
              </label>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex gap-2">
        <input className="input" type="number" min={0} placeholder="e.g. 45" value={days} onChange={(e) => setDays(e.target.value)} />
        <button className="btn shrink-0">{t('addReminder')}</button>
      </form>
      <div className="mt-5 flex justify-end"><button className="btn-ghost" onClick={onClose}>{t('close')}</button></div>
    </Modal>
  )
}
