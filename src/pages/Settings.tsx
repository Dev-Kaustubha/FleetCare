import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth'
import { useI18n, type Lang } from '../i18n'
import { supabase } from '../lib/supabase'
import LanguageSwitch from '../components/LanguageSwitch'
import Switch from '../components/Switch'
import { Field, Notice } from '../components/AuthShell'

const ZONES = ['Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Colombo', 'Asia/Dubai', 'Europe/London', 'America/New_York', 'UTC']

type Org = { id: string; name: string; timezone: string | null }

export default function Settings() {
  const { t } = useI18n()
  const { profile, session, refreshProfile } = useAuth()
  const isOwner = profile?.role === 'owner'

  const [org, setOrg] = useState<Org | null>(null)
  const [orgName, setOrgName] = useState('')
  const [zone, setZone] = useState('Asia/Kolkata')
  const [myName, setMyName] = useState(profile?.full_name ?? '')
  const [prefs, setPrefs] = useState<Record<string, unknown>>({})
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!profile) return
    ;(async () => {
      const [o, p] = await Promise.all([
        profile.org_id ? supabase.from('organizations').select('id, name, timezone').eq('id', profile.org_id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('profiles').select('notification_prefs').eq('id', profile.id).maybeSingle(),
      ])
      const row = o.data as Org | null
      if (row) {
        setOrg(row)
        setOrgName(row.name)
        setZone(row.timezone || 'Asia/Kolkata')
      }
      setPrefs(((p.data as { notification_prefs: Record<string, unknown> | null } | null)?.notification_prefs) ?? {})
    })()
  }, [profile])

  const zones = ZONES.includes(zone) ? ZONES : [zone, ...ZONES]
  const emailOn = prefs.email !== false

  async function saveOrg(e: FormEvent) {
    e.preventDefault()
    if (!org || !orgName.trim()) return
    setBusy(true)
    setMsg(null)
    const { data, error } = await supabase.from('organizations').update({ name: orgName.trim(), timezone: zone }).eq('id', org.id).select('id')
    setBusy(false)
    if (error) return setMsg({ kind: 'error', text: t('somethingWrong') })
    if (!data || data.length === 0) return setMsg({ kind: 'error', text: t('setNotAllowed') })
    setMsg({ kind: 'ok', text: t('setSaved') })
  }

  async function saveName(e: FormEvent) {
    e.preventDefault()
    if (!profile || !myName.trim()) return
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.from('profiles').update({ full_name: myName.trim() }).eq('id', profile.id)
    setBusy(false)
    if (error) return setMsg({ kind: 'error', text: t('somethingWrong') })
    await refreshProfile()
    setMsg({ kind: 'ok', text: t('setSaved') })
  }

  async function toggleEmail(on: boolean) {
    if (!profile) return
    const next = { ...prefs, email: on }
    setPrefs(next)
    const { error } = await supabase.from('profiles').update({ notification_prefs: next }).eq('id', profile.id)
    if (error) {
      setPrefs(prefs)
      setMsg({ kind: 'error', text: t('somethingWrong') })
    }
  }

  async function saveLang(l: Lang) {
    if (profile) await supabase.from('profiles').update({ language: l }).eq('id', profile.id)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 h-page">{t('settings')}</h1>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <form onSubmit={saveOrg} className="card mb-4">
        <h2 className="mb-4 text-xl font-semibold leading-7 text-navy">{t('setBusiness')}</h2>
        {!isOwner && <p className="mb-3 text-sm text-muted">{t('setOwnerOnly')}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('setBusinessName')}>
            <input className="input" value={orgName} onChange={(e) => setOrgName(e.target.value)} disabled={!isOwner} required />
          </Field>
          <Field label={t('setTimezone')}>
            <select className="input" value={zone} onChange={(e) => setZone(e.target.value)} disabled={!isOwner}>
              {zones.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </Field>
        </div>
        {isOwner && <div className="mt-4"><button className="btn" disabled={busy}>{t('save')}</button></div>}
      </form>

      <form onSubmit={saveName} className="card mb-4">
        <h2 className="mb-4 text-xl font-semibold leading-7 text-navy">{t('setAccount')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('fullName')}>
            <input className="input" value={myName} onChange={(e) => setMyName(e.target.value)} required />
          </Field>
          <Field label={t('email')}>
            <input className="input" value={session?.user.email ?? ''} disabled />
          </Field>
        </div>
        <p className="mt-3 text-sm text-muted">{t('setRole')}: <span className="font-semibold text-ink">{isOwner ? t('roleOwner') : t('roleMember')}</span></p>
        <div className="mt-4"><button className="btn" disabled={busy}>{t('save')}</button></div>
      </form>

      <div className="card mb-4">
        <h2 className="mb-4 text-xl font-semibold leading-7 text-navy">{t('setNotifications')}</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-medium">{t('setEmailReminders')}</div>
            <div className="text-sm text-muted">{t('setEmailRemindersHint')}</div>
          </div>
          <Switch checked={emailOn} onChange={toggleEmail} label={t('setEmailReminders')} />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between gap-4">
          <div className="font-medium">{t('language')}</div>
          <LanguageSwitch onChange={saveLang} />
        </div>
      </div>
    </div>
  )
}
