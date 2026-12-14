import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import AuthShell, { Field, Notice } from '../components/AuthShell'

export default function Forgot() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset`,
    })
    if (error) setError(error.message)
    else setSent(true)
    setBusy(false)
  }

  return (
    <AuthShell title={t('forgotPassword')}>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        {sent && <Notice kind="ok">{t('resetSent')}</Notice>}
        <Field label={t('email')}>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <button className="btn w-full" disabled={busy}>{t('sendResetLink')}</button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link to="/login" className="text-brand hover:underline">{t('backToLogin')}</Link>
      </p>
    </AuthShell>
  )
}
