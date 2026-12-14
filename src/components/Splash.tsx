import { useI18n } from '../i18n'

export default function Splash() {
  const { t } = useI18n()
  return <div className="flex min-h-screen items-center justify-center text-sm text-muted">{t('loading')}</div>
}
