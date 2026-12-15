import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import { supabase } from '../lib/supabase'
import { Notice } from '../components/AuthShell'
import { fmtDate } from '../lib/docs'

type Member = { id: string; full_name: string | null; role: string; status: string | null }
type Invite = { id: string; email: string; role: string; created_at: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Family() {
  const { t } = useI18n()
  const { profile } = useAuth()
  const isOwner = profile?.role === 'owner'
  const [members, setMembers] = useState<Member[] | null>(null)
  const [invites, setInvites] = useState<Invite[]>([])
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [m, i] = await Promise.all([
      supabase.from('profiles').select('id, full_name, role, status').order('created_at'),
      supabase.from('invitations').select('id, email, role, created_at').is('accepted_at', null).order('created_at', { ascending: false }),
    ])
    setMembers((m.data as Member[]) ?? [])
    setInvites((i.data as Invite[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  async function invite(e: FormEvent) {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!EMAIL.test(value)) return setError(t('famBadEmail'))
    setBusy(true)
    setError('')
    const { error: err } = await supabase.from('invitations').insert({ email: value, role: 'member', invited_by: profile?.id })
    setBusy(false)
    if (err) return setError(err.code === '23505' ? t('famAlready') : t('somethingWrong'))
    setEmail('')
    load()
  }

  async function remove(id: string) {
    const { error: err } = await supabase.from('invitations').delete().eq('id', id)
    setError(err ? t('somethingWrong') : '')
    load()
  }

  const roleLabel = (r: string) => (r === 'owner' ? t('roleOwner') : t('roleMember'))

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 h-page">{t('familyMembers')}</h1>
      {error && <Notice kind="error">{error}</Notice>}

      <section className="card mb-4">
        <h2 className="mb-3 text-xl font-semibold leading-7 text-navy">{t('famMembers')}</h2>
        {members === null ? (
          <p className="text-sm text-muted">{t('loading')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-tint text-sm font-semibold text-blue-ink" aria-hidden>
                    {(m.full_name ?? '?').trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="font-medium">
                    {m.full_name || '—'}
                    {m.id === profile?.id && <span className="ml-2 text-xs font-semibold text-muted">({t('famYou')})</span>}
                  </span>
                </div>
                <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-semibold text-ink">{roleLabel(m.role)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-1 text-xl font-semibold leading-7 text-navy">{t('famInvite')}</h2>
        {isOwner ? (
          <>
            <p className="mb-3 text-sm text-muted">{t('famInviteHint')}</p>
            <form onSubmit={invite} className="mb-5 flex flex-col gap-2 sm:flex-row">
              <input className="input" type="email" inputMode="email" autoComplete="off" placeholder="name@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn shrink-0" disabled={busy}>{t('famAddInvite')}</button>
            </form>
          </>
        ) : (
          <p className="mb-3 text-sm text-muted">{t('famOwnerOnly')}</p>
        )}
        <h3 className="mb-2 text-sm font-semibold text-muted">{t('famPending')}</h3>
        {invites.length === 0 ? (
          <p className="text-sm text-muted">{t('famNoPending')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {invites.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium">{i.email}</div>
                  <div className="text-xs text-muted">{t('famInvitedOn')}: {fmtDate(i.created_at.slice(0, 10))}</div>
                </div>
                {isOwner && <button className="btn-ghost !px-3 !py-1.5 text-bad" onClick={() => remove(i.id)}>{t('famRemove')}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
