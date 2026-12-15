import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Truck, FileText, Wrench, Bell, BarChart3, Settings, LogOut, MoreHorizontal,
} from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import Logo from './Logo'
import LanguageSwitch from './LanguageSwitch'
import { useAuth } from '../auth'
import { useI18n, type Lang, type TKey } from '../i18n'
import { supabase } from '../lib/supabase'

type Item = { to: string; label: TKey; icon: ComponentType<{ size?: number }>; end?: boolean }

const items: Item[] = [
  { to: '/', label: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/vehicles', label: 'vehicles', icon: Truck },
  { to: '/documents', label: 'documents', icon: FileText },
  { to: '/maintenance', label: 'maintenance', icon: Wrench },
  { to: '/reminders', label: 'reminders', icon: Bell },
  { to: '/reports', label: 'reports', icon: BarChart3 },
  { to: '/settings', label: 'settings', icon: Settings },
]
const mobileItems: Item[] = [items[0], items[1], items[2], items[3]]
const moreItems: Item[] = [items[4], items[5], items[6]]

export default function Layout() {
  const { t } = useI18n()
  const { profile, signOut } = useAuth()
  const [moreOpen, setMoreOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setMoreOpen(false), [pathname])
  // Two people can use one login at once. When this window is used again after a while,
  // reload the page data so the other person's changes show up (unless a form is open).
  const [refreshKey, setRefreshKey] = useState(0)
  useEffect(() => {
    let hiddenAt = 0
    const busy = () => {
      const a = document.activeElement
      return !!document.querySelector('[role="dialog"]') || a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement || a instanceof HTMLSelectElement
    }
    const back = () => {
      if (hiddenAt && Date.now() - hiddenAt > 20000 && !busy()) setRefreshKey((k) => k + 1)
      hiddenAt = 0
    }
    const onVis = () => (document.hidden ? (hiddenAt = Date.now()) : back())
    const onBlur = () => (hiddenAt = Date.now())
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', back)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', back)
    }
  }, [])
  const moreActive = moreItems.some((i) => pathname.startsWith(i.to))

  // Keep the saved language of this person in sync with the switcher.
  async function saveLang(l: Lang) {
    if (profile) await supabase.from('profiles').update({ language: l }).eq('id', profile.id)
  }

  return (
    <div className="min-h-screen md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-navy p-6 md:flex">
        <Logo light />
        <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-[120ms] ${
                  isActive ? 'bg-brand text-white' : 'text-neutral-80 hover:bg-neutral-30 hover:text-white'
                }`
              }
            >
              <Icon size={20} /> {t(label)}
            </NavLink>
          ))}
        </nav>
        <button onClick={signOut} className="mt-4 flex items-center gap-2 border-t border-neutral-30 px-4 pt-4 text-sm font-semibold text-neutral-80 transition-colors duration-[120ms] hover:text-white">
          <LogOut size={18} /> {t('signOut')}
        </button>
      </aside>

      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-white px-4 md:h-16 md:px-6">
        <div className="md:hidden"><Logo /></div>
        <div className="hidden items-center gap-3 md:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-tint text-xs font-semibold text-blue-ink" aria-hidden>
            {(profile?.full_name ?? '?').trim().charAt(0).toUpperCase()}
          </span>
          <span className="text-sm font-semibold text-ink">{profile?.full_name}</span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitch onChange={saveLang} />
          <button onClick={signOut} className="text-muted hover:text-ink md:hidden" aria-label={t('signOut')}><LogOut size={18} /></button>
        </div>
      </header>

      <main className="px-4 pb-24 pt-6 md:px-6 md:pb-10">
        <Outlet key={refreshKey} />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-5 border-t border-line bg-white box-content pb-[env(safe-area-inset-bottom)] md:hidden">
        {mobileItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${isActive ? 'text-brand' : 'text-muted'}`
            }
          >
            <Icon size={20} /> {t(label)}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          aria-expanded={moreOpen}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${moreActive || moreOpen ? 'text-brand' : 'text-muted'}`}
        >
          <MoreHorizontal size={20} /> {t('more')}
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-30 md:hidden" onClick={() => setMoreOpen(false)}>
          <div
            className="surface-enter absolute inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] rounded-xl border border-line bg-white p-2 shadow-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {moreItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold ${isActive ? 'bg-blue-tint text-brand' : 'text-ink hover:bg-chip'}`
                }
              >
                <Icon size={20} /> {t(label)}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
