import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText, Wrench } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import DocumentsTab from './vehicle/DocumentsTab'
import MaintenanceTab from './vehicle/MaintenanceTab'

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
        <h1 className="text-2xl font-bold text-navy">{v.registration_number}</h1>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info k={t('manufacturer')} v={v.manufacturer || '—'} />
          <Info k={t('model')} v={v.model || '—'} />
          <Info k={t('chassisNo')} v={v.chassis_number || '—'} />
          <Info k={t('odometer')} v={v.current_odometer_km.toLocaleString('en-IN')} />
        </dl>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSp({ tab: key }, { replace: true })}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-base font-semibold transition ${
              tab === key ? 'border-brand bg-brand text-white shadow-sm' : 'border-line bg-white text-ink hover:bg-surface'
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
    </div>
  )
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-muted">{k}</dt>
      <dd className="font-medium text-ink">{v}</dd>
    </div>
  )
}
