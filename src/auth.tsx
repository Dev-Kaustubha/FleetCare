import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'

export type Profile = {
  id: string
  org_id: string | null
  full_name: string | null
  role: 'owner' | 'member'
  language: 'en' | 'hi'
}

type Ctx = {
  session: Session | null
  profile: Profile | null
  profileError: string
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileError, setProfileError] = useState('')
  const [loading, setLoading] = useState(true)
  const loadedFor = useRef<string | null>(null)

  const loadProfile = useCallback(async (uid: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, org_id, full_name, role, language')
      .eq('id', uid)
      .maybeSingle()
    if (error) console.error('profile load failed', error)
    setProfileError(error ? error.message : data ? '' : 'No profile row found for this user id: ' + uid)
    setProfile((data as Profile | null) ?? null)
    loadedFor.current = uid
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session) await loadProfile(data.session.user.id)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) {
        setProfile(null)
        loadedFor.current = null
        return
      }
      if (loadedFor.current === s.user.id) return // token refresh etc.
      setLoading(true)
      // Do not await Supabase calls directly inside this callback.
      setTimeout(async () => {
        await loadProfile(s.user.id)
        setLoading(false)
      }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    if (session) await loadProfile(session.user.id)
  }, [session, loadProfile])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  return (
    <AuthContext.Provider value={{ session, profile, profileError, loading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
