import type { ReactNode } from 'react'
import Logo from './Logo'
import LanguageSwitch from './LanguageSwitch'
import { useI18n } from '../i18n'

export default function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4"><LanguageSwitch /></div>
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <Logo />
        <p className="max-w-sm text-sm text-muted">{t('tagline')}</p>
      </div>
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="mb-5 text-xl font-semibold leading-7 text-navy">{title}</h1>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  )
}

export function Notice({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) {
  const cls = kind === 'error' ? 'border-bad/30 bg-bad-soft text-bad-ink' : 'border-ok/30 bg-ok-soft text-ok-ink'
  return <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${cls}`}>{children}</p>
}
