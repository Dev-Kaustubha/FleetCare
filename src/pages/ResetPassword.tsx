import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import AuthShell, { Field, Notice } from '../components/AuthShell'
import PasswordInput from '../components/PasswordInput'

export default function ResetPassword() {
  const { t } = useI18n()
  const { session, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) setError(error.message)
    else setDone(true)
    setBusy(false)
  }

  return (
    <AuthShell title={t('newPassword')}>
      {!loading && !session ? (
        <Notice kind="error">{t('resetNeedsLink')}</Notice>
      ) : (
        <form onSubmit={submit}>
          {error && <Notice kind="error">{error}</Notice>}
          {done && <Notice kind="ok">{t('passwordUpdated')}</Notice>}
          <Field label={t('newPassword')}>
            <PasswordInput autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <button className="btn w-full" disabled={busy || done}>{t('savePassword')}</button>
        </form>
      )}
      <p className="mt-5 text-center text-sm">
        <Link to="/" className="text-brand hover:underline">{t('backToLogin')}</Link>
      </p>
    </AuthShell>
  )
}
