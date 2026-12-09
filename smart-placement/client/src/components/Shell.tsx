import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Button } from './ui'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-sm font-semibold ${isActive ? 'bg-white/15 text-white' : 'text-paper/80 hover:bg-white/10'}`

export function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null
  const links =
    user.role === 'student'
      ? [
          ['/', 'Overview'],
          ['/profile', 'Profile'],
          ['/jobs', 'Opportunities'],
          ['/applications', 'Applications'],
        ]
      : user.role === 'officer'
        ? [
            ['/', 'Overview'],
            ['/directory', 'Students and drives'],
            ['/jobs', 'Openings'],
            ['/applications', 'Applications'],
          ]
        : [
            ['/', 'Overview'],
            ['/directory', 'Company'],
            ['/jobs', 'Openings'],
            ['/applications', 'Candidates'],
          ]

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-pine-dark text-white md:min-h-screen">
        <div className="px-4 py-5">
          <p className="font-display text-2xl">SPCMS</p>
          <p className="text-sm text-paper/70">Smart Placement & Career Management</p>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-3 pb-4 md:block md:space-y-1 md:px-3">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div>
        <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 md:px-8">
          <div>
            <p className="font-semibold">{user.fullName}</p>
            <p className="text-sm capitalize text-moss">{user.role}</p>
          </div>
          <Button
            tone="ghost"
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            Sign out
          </Button>
        </header>
        <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
