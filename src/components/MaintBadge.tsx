import { useI18n, type TKey } from '../i18n'
import type { MaintState, MaintStatusRow } from '../lib/maint'

const styles: Record<MaintState, { cls: string; label: TKey }> = {
  ok: { cls: 'bg-ok-soft text-ok-ink', label: 'maintStatusOk' },
  due_soon: { cls: 'bg-warn-soft text-warn-ink', label: 'maintStatusSoon' },
  overdue: { cls: 'bg-bad-soft text-bad-ink', label: 'maintStatusOverdue' },
}

export function MaintBadge({ status }: { status: MaintState }) {
  const { t } = useI18n()
  const s = styles[status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {t(s.label)}
    </span>
  )
}

// "12 days left · 340 km left" (or "overdue" versions)
export function MaintRemaining({ row }: { row: MaintStatusRow }) {
  const { t } = useI18n()
  const parts: string[] = []
  if (row.days_remaining != null) {
    const n = Math.abs(row.days_remaining)
    parts.push(`${n} ${row.days_remaining < 0 ? t('daysOverdue') : t('daysLeft')}`)
  }
  if (row.km_remaining != null) {
    const n = Math.abs(row.km_remaining).toLocaleString('en-IN')
    parts.push(`${n} ${row.km_remaining < 0 ? t('kmOver') : t('kmLeft')}`)
  }
  return <>{parts.join(' · ')}</>
}
