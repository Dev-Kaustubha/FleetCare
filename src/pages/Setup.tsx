import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import AuthShell, { Field, Notice } from '../components/AuthShell'
import Splash from '../components/Splash'

export default function Setup() {
  const { t } = useI18n()
  const { session, profile, loading, refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  if (profile?.org_id) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('create_organization', { org_name: name.trim() })
    if (error) {
      setError(error.message)
      setBusy(false)
      return
    }
    await refreshProfile()
    navigate('/', { replace: true })
  }

  return (
    <AuthShell title={t('setupTitle')}>
      <p className="mb-5 text-sm text-muted">{t('setupSubtitle')}</p>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label={t('orgName')}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Shiv Madhu Roadlines" required />
        </Field>
        <button className="btn w-full" disabled={busy || !name.trim()}>{t('createOrg')}</button>
      </form>
      <p className="mt-5 text-center text-sm">
        <button className="text-muted hover:text-ink" onClick={signOut}>{t('signOut')}</button>
      </p>
    </AuthShell>
  )
}
