import { useI18n, type TKey } from '../i18n'
import type { DocRow, DocStatus } from '../lib/docs'

const styles: Record<DocStatus, { cls: string; label: TKey }> = {
  valid: { cls: 'bg-green-50 text-ok', label: 'statusValid' },
  expiring_soon: { cls: 'bg-amber-50 text-warn', label: 'statusExpiring' },
  expired: { cls: 'bg-red-50 text-bad', label: 'statusExpired' },
}

export function StatusBadge({ status }: { status: DocStatus }) {
  const { t } = useI18n()
  const s = styles[status]
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{t(s.label)}</span>
}

export function DaysText({ doc }: { doc: DocRow }) {
  const { t } = useI18n()
  if (doc.days_remaining === null || doc.days_remaining === undefined) return null
  const n = Math.abs(doc.days_remaining)
  return <>{doc.days_remaining < 0 ? `${n} ${t('daysOverdue')}` : `${n} ${t('daysLeft')}`}</>
}

export function StatusFilter({
  value, onChange, counts,
}: { value: 'all' | DocStatus; onChange: (v: 'all' | DocStatus) => void; counts: Record<'all' | DocStatus, number> }) {
  const { t } = useI18n()
  const opts: { v: 'all' | DocStatus; label: TKey }[] = [
    { v: 'all', label: 'filterAll' },
    { v: 'valid', label: 'statusValid' },
    { v: 'expiring_soon', label: 'statusExpiring' },
    { v: 'expired', label: 'statusExpired' },
  ]
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {opts.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
            value === o.v ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-surface'
          }`}
        >
          {t(o.label)} ({counts[o.v]})
        </button>
      ))}
    </div>
  )
}
