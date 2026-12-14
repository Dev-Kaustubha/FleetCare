import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import { DaysText, StatusBadge, StatusFilter } from '../components/StatusBadge'
import { fmtDate, type Category, type DocRow, type DocStatus } from '../lib/docs'

// All documents of the whole fleet, most urgent first.
export default function Documents() {
  const { t } = useI18n()
  const [docs, setDocs] = useState<DocRow[] | null>(null)
  const [veh, setVeh] = useState<Map<string, string>>(new Map())
  const [cats, setCats] = useState<Map<string, string>>(new Map())
  const [filter, setFilter] = useState<'all' | DocStatus>('all')

  useEffect(() => {
    ;(async () => {
      const [d, v, c] = await Promise.all([
        supabase.from('documents_with_status').select('*').eq('is_active', true).order('expiry_date'),
        supabase.from('vehicles').select('id, registration_number'),
        supabase.from('document_categories').select('id, name, is_preset'),
      ])
      setDocs((d.data as DocRow[]) ?? [])
      setVeh(new Map(((v.data as { id: string; registration_number: string }[]) ?? []).map((x) => [x.id, x.registration_number])))
      setCats(new Map(((c.data as Category[]) ?? []).map((x) => [x.id, x.name])))
    })()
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

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-5 text-2xl font-bold text-navy">{t('documents')}</h1>
      {docs === null ? (
        <p className="text-sm text-muted">{t('loading')}</p>
      ) : docs.length === 0 ? (
        <div className="card py-12 text-center text-sm text-muted">{t('noDocsFleet')}</div>
      ) : (
        <>
          <StatusFilter value={filter} onChange={setFilter} counts={counts} />
          <div className="grid gap-3">
            {shown.map((d) => (
              <Link key={d.id} to={`/vehicles/${d.vehicle_id}?tab=documents`} className="card flex flex-wrap items-center justify-between gap-3 transition hover:shadow-md">
                <div>
                  <div className="font-semibold text-navy">{veh.get(d.vehicle_id) ?? '—'} · {(d.category_id && cats.get(d.category_id)) || d.name}</div>
                  <div className="text-sm text-muted">{d.document_number || '—'}</div>
                </div>
                <div className="text-right text-sm">
                  <div className="mb-1"><StatusBadge status={d.status} /></div>
                  <div className="text-muted">{fmtDate(d.expiry_date)} · <DaysText doc={d} /></div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
