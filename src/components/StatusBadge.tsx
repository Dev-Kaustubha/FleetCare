import { useI18n, type TKey } from '../i18n'
import type { DocRow, DocStatus } from '../lib/docs'

const styles: Record<DocStatus, { cls: string; label: TKey }> = {
  valid: { cls: 'bg-ok-soft text-ok-ink', label: 'statusValid' },
  expiring_soon: { cls: 'bg-warn-soft text-warn-ink', label: 'statusExpiring' },
  expired: { cls: 'bg-bad-soft text-bad-ink', label: 'statusExpired' },
}

export function StatusBadge({ status }: { status: DocStatus }) {
  const { t } = useI18n()
  const s = styles[status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {t(s.label)}
    </span>
  )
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
            value === o.v ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-chip'
          }`}
        >
          {t(o.label)} ({counts[o.v]})
        </button>
      ))}
    </div>
  )
}
