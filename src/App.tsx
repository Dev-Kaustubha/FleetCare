import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { configured } from './lib/supabase'
import { useAuth } from './auth'
import { useI18n } from './i18n'
import Layout from './components/Layout'
import Splash from './components/Splash'
import Login from './pages/Login'
import Forgot from './pages/Forgot'
import ResetPassword from './pages/ResetPassword'
import Setup from './pages/Setup'
import Dashboard from './pages/Dashboard'
import Vehicles from './pages/Vehicles'
import VehicleDetails from './pages/VehicleDetails'
import Documents from './pages/Documents'
import Maintenance from './pages/Maintenance'
import ComingSoon from './pages/ComingSoon'

function Protected() {
  const { session, profile, profileError, loading, signOut } = useAuth()
  const { t } = useI18n()
  if (loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  if (!profile)
    return (
      <div className="mx-auto mt-24 max-w-sm text-center text-sm">
        <p className="mb-3 text-bad">{t('profileMissing')}</p>
        {profileError && <p className="mono mb-4 break-words rounded-lg bg-bad-soft px-3 py-2 text-left text-xs text-bad-ink">{profileError}</p>}
        <button className="btn" onClick={signOut}>{t('signOut')}</button>
      </div>
    )
  if (!profile.org_id) return <Navigate to="/setup" replace />
  return <Outlet />
}

function PublicOnly() {
  const { session, loading } = useAuth()
  if (loading) return <Splash />
  if (session) return <Navigate to="/" replace />
  return <Outlet />
}

export default function App() {
  const { t } = useI18n()
  if (!configured)
    return (
      <div className="mx-auto mt-24 max-w-md px-4">
        <div className="card">
          <h1 className="mb-2 text-lg font-semibold text-navy">{t('setupMissingTitle')}</h1>
          <p className="text-sm text-muted">{t('setupMissingBody')}</p>
        </div>
      </div>
    )

  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot" element={<Forgot />} />
      </Route>
      <Route path="/reset" element={<ResetPassword />} />
      <Route path="/setup" element={<Setup />} />
      <Route element={<Protected />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="vehicles/:id" element={<VehicleDetails />} />
          <Route path="documents" element={<Documents />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="reminders" element={<ComingSoon title="reminders" />} />
          <Route path="reports" element={<ComingSoon title="reports" />} />
          <Route path="family" element={<ComingSoon title="familyMembers" />} />
          <Route path="settings" element={<ComingSoon title="settings" />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
