import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Button from '../../components/common/Button'
import { useAuth } from '../../contexts/AuthContext'

export default function TeacherLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      await login(f.get('username'), f.get('password'), 'teacher')
      navigate('/teacher')
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-indigo-teacher"><ArrowLeft aria-hidden="true" size={18} /> Back</Link>
      <h1 className="mt-6 text-3xl font-extrabold">Teacher sign in</h1>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
        <label className="flex flex-col gap-1 font-semibold">Username
          <input name="username" autoComplete="username" maxLength={64} required className="min-h-12 rounded-lg border-2 border-slate-300 px-3 font-normal" />
        </label>
        <label className="flex flex-col gap-1 font-semibold">Password
          <input name="password" type="password" autoComplete="current-password" maxLength={64} required className="min-h-12 rounded-lg border-2 border-slate-300 px-3 font-normal" />
        </label>
        {error && <p role="alert" className="rounded-lg bg-coral-100 p-3 font-semibold">{error}</p>}
        <Button type="submit" variant="teacher" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">Demonstration mode: accounts are fictional and sign-in is not production-grade security.</p>
    </main>
  )
}
