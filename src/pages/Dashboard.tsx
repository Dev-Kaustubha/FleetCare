import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck, FileText, Clock, AlertTriangle, Wrench, Gauge } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { useI18n, type TKey } from '../i18n'

type Counts = { vehicles: number; docs: number; docsSoon: number; docsExpired: number; maintSoon: number; maintOverdue: number }

async function count(table: string, filter?: (q: any) => any) {
  let q: any = supabase.from(table).select('*', { count: 'exact', head: true })
  if (filter) q = filter(q)
  const { count: c } = await q
  return c ?? 0
}

export default function Dashboard() {
  const { t } = useI18n()
  const { profile } = useAuth()
  const [c, setC] = useState<Counts | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [vehicles, docs, docsSoon, docsExpired, maintSoon, maintOverdue] = await Promise.all([
        count('vehicles', (q) => q.eq('status', 'active')),
        count('documents_with_status', (q) => q.eq('is_active', true)),
        count('documents_with_status', (q) => q.eq('is_active', true).eq('status', 'expiring_soon')),
        count('documents_with_status', (q) => q.eq('is_active', true).eq('status', 'expired')),
        count('maintenance_status', (q) => q.eq('status', 'due_soon')),
        count('maintenance_status', (q) => q.eq('status', 'overdue')),
      ])
      if (alive) setC({ vehicles, docs, docsSoon, docsExpired, maintSoon, maintOverdue })
    })()
    return () => { alive = false }
  }, [])

  const hour = new Date().getHours()
  const greeting: TKey = hour < 12 ? 'goodMorning' : hour < 17 ? 'goodAfternoon' : 'goodEvening'
  const first = profile?.full_name?.split(' ')[0]

  const cards: { label: TKey; value: number | undefined; icon: typeof Truck; tone: string; to: string }[] = [
    { label: 'totalVehicles', value: c?.vehicles, icon: Truck, tone: 'text-blue-ink bg-blue-tint', to: '/vehicles' },
    { label: 'totalDocuments', value: c?.docs, icon: FileText, tone: 'text-blue-ink bg-blue-tint', to: '/documents' },
    { label: 'docsExpiringSoon', value: c?.docsSoon, icon: Clock, tone: 'text-warn-ink bg-warn-soft', to: '/documents' },
    { label: 'docsExpired', value: c?.docsExpired, icon: AlertTriangle, tone: 'text-bad-ink bg-bad-soft', to: '/documents' },
    { label: 'maintDueSoon', value: c?.maintSoon, icon: Wrench, tone: 'text-warn-ink bg-warn-soft', to: '/maintenance' },
    { label: 'maintOverdue', value: c?.maintOverdue, icon: Gauge, tone: 'text-bad-ink bg-bad-soft', to: '/maintenance' },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="h-page">{t(greeting)}{first ? `, ${first}` : ''}</h1>
      <p className="mb-6 text-sm text-muted">{t('welcomeBack')}</p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, tone, to }) => (
          <Link key={label} to={to} className="card transition-shadow duration-[120ms] hover:border-brand/40 hover:shadow-lift">
            <div className={`mb-3 inline-flex rounded-lg p-2 ${tone}`}><Icon size={20} /></div>
            <div className="text-4xl font-bold leading-[44px] tracking-[-0.5px] text-navy max-md:text-[26px] max-md:leading-[34px]">{value ?? '–'}</div>
            <div className="mt-1 text-sm text-muted">{t(label)}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
