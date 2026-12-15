import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText, Trash2, Wrench } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import DocumentsTab from './vehicle/DocumentsTab'
import MaintenanceTab from './vehicle/MaintenanceTab'
import ConfirmDelete from '../components/ConfirmDelete'
import { deleteVehicle } from '../lib/remove'

type Vehicle = {
  id: string
  registration_number: string
  chassis_number: string | null
  manufacturer: string | null
  model: string | null
  current_odometer_km: number
}

export default function VehicleDetails() {
  const { t } = useI18n()
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const tab = sp.get('tab') === 'maintenance' ? 'maintenance' : 'documents'
  const [v, setV] = useState<Vehicle | null | undefined>(undefined)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const navigate = useNavigate()

  const loadVehicle = useCallback(async () => {
    if (!id) return
    const { data } = await supabase
      .from('vehicles')
      .select('id, registration_number, chassis_number, manufacturer, model, current_odometer_km')
      .eq('id', id)
      .maybeSingle()
    setV((data as Vehicle | null) ?? null)
  }, [id])

  useEffect(() => { loadVehicle() }, [loadVehicle])

  if (v === undefined) return <p className="text-sm text-muted">{t('loading')}</p>
  if (v === null)
    return (
      <div className="mx-auto max-w-6xl">
        <Link to="/vehicles" className="text-sm font-medium text-brand">← {t('backToVehicles')}</Link>
        <p className="mt-4 text-sm text-muted">{t('vehicleNotFound')}</p>
      </div>
    )

  const tabs = [
    { key: 'documents', label: t('documents'), icon: FileText },
    { key: 'maintenance', label: t('maintenance'), icon: Wrench },
  ] as const

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/vehicles" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand"><ArrowLeft size={15} /> {t('backToVehicles')}</Link>

      <div className="card mb-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="mono text-[22px] leading-[30px] text-navy md:text-[28px] md:leading-9">{v.registration_number}</h1>
          <button className="btn-ghost shrink-0 gap-1.5 !px-3 !py-2 text-bad" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> {t('delete')}</button>
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info k={t('manufacturer')} v={v.manufacturer || '—'} />
          <Info k={t('model')} v={v.model || '—'} />
          <Info k={t('chassisNo')} v={v.chassis_number || '—'} mono />
          <Info k={t('odometer')} v={`${v.current_odometer_km.toLocaleString('en-IN')} KM`} mono />
        </dl>
      </div>

      <div className="mb-5 flex border-b border-line" role="tablist">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSp({ tab: key }, { replace: true })}
            role="tab"
            aria-selected={tab === key}
            className={`-mb-px flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors duration-[120ms] sm:flex-none sm:justify-start ${
              tab === key ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>

      {tab === 'documents' ? (
        <DocumentsTab vehicleId={v.id} />
      ) : (
        <MaintenanceTab vehicleId={v.id} odometer={v.current_odometer_km} onChanged={loadVehicle} />
      )}
      {confirmDelete && (
        <ConfirmDelete title={t('deleteVehTitle')} body={t('deleteVehBody')} name={v.registration_number} onConfirm={() => deleteVehicle(v.id)} onClose={() => setConfirmDelete(false)} onDone={() => navigate('/vehicles', { replace: true })} />
      )}
    </div>
  )
}

function Info({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted">{k}</dt>
      <dd className={`mt-0.5 break-words ${mono ? 'mono text-[13px]' : 'font-medium'} text-ink`}>{v}</dd>
    </div>
  )
}
