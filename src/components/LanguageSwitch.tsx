import { useI18n, type Lang } from '../i18n'

export default function LanguageSwitch({ dark = false, onChange }: { dark?: boolean; onChange?: (l: Lang) => void }) {
  const { lang, setLang } = useI18n()
  const base = 'px-2.5 py-1 text-xs font-semibold transition'
  const on = dark ? 'bg-white text-navy' : 'bg-navy text-white'
  const off = dark ? 'text-white/70 hover:text-white' : 'text-muted hover:text-ink'
  const pick = (l: Lang) => {
    setLang(l)
    onChange?.(l)
  }
  return (
    <div className={`inline-flex overflow-hidden rounded-lg border ${dark ? 'border-white/30' : 'border-line'}`}>
      <button type="button" className={`${base} ${lang === 'en' ? on : off}`} onClick={() => pick('en')}>EN</button>
      <button type="button" className={`${base} ${lang === 'hi' ? on : off}`} onClick={() => pick('hi')}>हिं</button>
    </div>
  )
}
