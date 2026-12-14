import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useI18n } from '../i18n'
import AuthShell, { Field, Notice } from '../components/AuthShell'
import PasswordInput from '../components/PasswordInput'

export default function Login() {
  const { t } = useI18n()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
      })
      if (error) setError(error.message)
      else if (!data.session) {
        setInfo(t('checkEmail'))
        setMode('in')
      }
    }
    setBusy(false)
  }

  return (
    <AuthShell title={mode === 'in' ? t('signIn') : t('signUp')}>
      <form onSubmit={submit}>
        {error && <Notice kind="error">{error}</Notice>}
        {info && <Notice kind="ok">{info}</Notice>}
        {mode === 'up' && (
          <Field label={t('fullName')}>
            <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </Field>
        )}
        <Field label={t('email')}>
          <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label={t('password')}>
          <PasswordInput
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {mode === 'up' && <span className="mt-1 block text-xs text-muted">{t('passwordHint')}</span>}
        </Field>
        <button className="btn w-full" disabled={busy}>
          {mode === 'in' ? t('signIn') : t('signUp')}
        </button>
      </form>
      <div className="mt-5 flex flex-col gap-2 text-center text-sm">
        {mode === 'in' && (
          <Link to="/forgot" className="text-brand hover:underline">{t('forgotPassword')}</Link>
        )}
        <button
          type="button"
          className="text-muted hover:text-ink"
          onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); setInfo('') }}
        >
          {mode === 'in' ? t('noAccount') : t('haveAccount')}{' '}
          <span className="font-semibold text-brand">{mode === 'in' ? t('signUp') : t('signIn')}</span>
        </button>
      </div>
    </AuthShell>
  )
}
