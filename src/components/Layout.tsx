import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard, Truck, FileText, Wrench, Bell, BarChart3, Users, Settings, LogOut, MoreHorizontal,
} from 'lucide-react'
import type { ComponentType } from 'react'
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
  { to: '/family', label: 'familyMembers', icon: Users },
  { to: '/settings', label: 'settings', icon: Settings },
]
const mobileItems: Item[] = [
  items[0], items[1], items[2], items[3],
  { to: '/settings', label: 'more', icon: MoreHorizontal },
]

export default function Layout() {
  const { t } = useI18n()
  const { profile, signOut } = useAuth()

  // Keep the saved language of this person in sync with the switcher.
  async function saveLang(l: Lang) {
    if (profile) await supabase.from('profiles').update({ language: l }).eq('id', profile.id)
  }

  return (
    <div className="min-h-screen md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-navy p-4 md:flex">
        <div className="px-2 py-3"><Logo light /></div>
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-brand text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon size={18} /> {t(label)}
            </NavLink>
          ))}
        </nav>
        <button onClick={signOut} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">
          <LogOut size={18} /> {t('signOut')}
        </button>
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:px-8">
        <div className="md:hidden"><Logo /></div>
        <div className="hidden text-sm text-muted md:block">{profile?.full_name}</div>
        <div className="flex items-center gap-3">
          <LanguageSwitch onChange={saveLang} />
          <button onClick={signOut} className="text-muted hover:text-ink md:hidden" aria-label={t('signOut')}><LogOut size={18} /></button>
        </div>
      </header>

      <main className="px-4 pb-28 pt-6 md:px-8 md:pb-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {mobileItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-brand' : 'text-muted'}`
            }
          >
            <Icon size={20} /> {t(label)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
