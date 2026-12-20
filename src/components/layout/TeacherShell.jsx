import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, BookOpen, Gift, FileText, LogOut } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import ConnectionBanner from '../common/ConnectionBanner'
import { isDemoMode } from '../../repositories'

const item = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-base font-semibold ${isActive ? 'bg-white text-slate-teacher' : 'text-white/90 hover:bg-white/10'}`

// Teacher identity: calmer slate/indigo, sidebar navigation, denser content than the student portal.
export default function TeacherShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-slate-50 md:grid md:grid-cols-[15rem_1fr]">
      <aside className="bg-slate-teacher p-4 text-white print:hidden">
        <p className="text-xl font-extrabold">LifeFeel Teacher</p>
        <p className="mb-6 text-sm text-white/80">{user.displayName}</p>
        <nav aria-label="Teacher navigation" className="flex flex-col gap-1">
          <NavLink to="/teacher" end className={item}><LayoutDashboard aria-hidden="true" size={20} /> Dashboard</NavLink>
          <NavLink to="/teacher/students" className={item}><Users aria-hidden="true" size={20} /> Students</NavLink>
          <NavLink to="/teacher/activities" className={item}><BookOpen aria-hidden="true" size={20} /> Activities</NavLink>
          <NavLink to="/teacher/rewards" className={item}><Gift aria-hidden="true" size={20} /> Rewards</NavLink>
          <NavLink to="/teacher/reports" className={item}><FileText aria-hidden="true" size={20} /> Reports</NavLink>
          <button type="button" onClick={() => { logout(); navigate('/') }} className="mt-4 flex min-h-11 items-center gap-3 rounded-lg px-3 text-base font-semibold text-white/90 hover:bg-white/10">
            <LogOut aria-hidden="true" size={20} /> Log out
          </button>
        </nav>
        {isDemoMode && <p className="mt-8 rounded-lg bg-white/10 p-3 text-xs">Demo mode: data is stored in this browser only and is not synchronised.</p>}
      </aside>
      <main className="min-w-0 p-6 md:p-8"><ConnectionBanner audience="teacher" /><Outlet /></main>
    </div>
  )
}
