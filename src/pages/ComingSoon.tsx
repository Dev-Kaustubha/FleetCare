import { Hammer } from 'lucide-react'
import { useI18n, type TKey } from '../i18n'

export default function ComingSoon({ title }: { title: TKey }) {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-5 text-2xl font-bold text-navy">{t(title)}</h1>
      <div className="card flex flex-col items-center gap-2 py-14 text-center">
        <Hammer size={32} className="text-muted" />
        <h2 className="text-lg font-semibold text-navy">{t('comingSoon')}</h2>
        <p className="text-sm text-muted">{t('comingSoonHint')}</p>
      </div>
    </div>
  )
}
