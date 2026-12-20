import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Home, Gift, Settings, LogOut } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import ConnectionBanner from '../common/ConnectionBanner'

const link = ({ isActive }) =>
  `flex min-h-[var(--min-touch)] items-center gap-2 rounded-pill px-5 text-lg font-bold ${isActive ? 'bg-sky-500 text-white' : 'text-sky-700 hover:bg-sky-100'}`

export default function StudentShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b-4 border-sky-100 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/student" className="flex items-center gap-3 text-xl font-extrabold">
            <span aria-hidden="true" className="text-4xl">{user.avatar}</span>
            <span>{user.displayName}</span>
          </Link>
          <nav aria-label="Student navigation" className="flex flex-wrap gap-2">
            <NavLink to="/student" end className={link}><Home aria-hidden="true" /> Home</NavLink>
            <NavLink to="/student/rewards" className={link}><Gift aria-hidden="true" /> Stars</NavLink>
            <NavLink to="/student/settings" className={link}><Settings aria-hidden="true" /> Settings</NavLink>
            <button type="button" onClick={() => { logout(); navigate('/') }} className="flex min-h-[var(--min-touch)] items-center gap-2 rounded-pill px-5 text-lg font-bold text-ink-soft hover:bg-sky-50">
              <LogOut aria-hidden="true" /> Bye
            </button>
          </nav>
        </div>
      </header>
      <ConnectionBanner audience="student" />
      <main className="mx-auto max-w-5xl px-4 py-8"><Outlet /></main>
    </div>
  )
}
