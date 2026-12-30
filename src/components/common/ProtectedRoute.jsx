import { Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

// Client-side guard. The REAL enforcement is database RLS (Phase 5); this stops the UI from
// rendering pages for the wrong role. A student visiting /teacher is sent to their own home.
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-8 text-center text-xl" role="status">Loading…</p>
  if (!user) return <Navigate to={`/${role}/login`} replace />
  if (user.role !== role) return <Navigate to={user.role === 'student' ? '/student' : '/teacher'} replace />
  return children
}
