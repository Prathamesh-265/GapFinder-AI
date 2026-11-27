import { NavLink, Link } from 'react-router-dom'
import { Activity, CalendarRange, ListChecks, LogOut, TrendingUp, UploadCloud } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export const links = [
  { to: '/upload', label: 'Materials', icon: UploadCloud },
  { to: '/quiz', label: 'Quiz', icon: ListChecks },
  { to: '/gap-report', label: 'Gap report', icon: Activity },
  { to: '/plan', label: 'Plan', icon: CalendarRange },
  { to: '/dashboard', label: 'Progress', icon: TrendingUp },
]

export function Logo() {
  return (
    <Link to="/upload" className="flex items-center gap-2.5 font-display text-xl font-extrabold">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink">
        <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true">
          <path d="M3 17h7l3-8 5 15 3-7h8" fill="none" stroke="#2DD4BF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      GapFinder
    </Link>
  )
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-ink text-white' : 'text-ink/70 hover:bg-ink/5'}`

  return (
    <>
      <nav className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Logo />
          <div className="hidden items-center gap-1 md:flex">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>)}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink/60 lg:block">{user?.name}</span>
            <button onClick={logout} className="btn-ghost !px-3 !py-2" aria-label="Log out"><LogOut size={16} /></button>
          </div>
        </div>
      </nav>

      {/* phones get a tab bar at the bottom, easier to reach with a thumb */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-teal' : 'text-ink/60'}`}>
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </>
  )
}
