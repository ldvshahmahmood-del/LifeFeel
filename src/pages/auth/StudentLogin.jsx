import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Button from '../../components/common/Button'
import { repository } from '../../repositories'
import { useAuth } from '../../contexts/AuthContext'
import { unlockAudio } from '../../utils/audio'

// Child-friendly sign-in: tap your picture, then tap your 4-digit secret number.
export default function StudentLogin() {
  const [students, setStudents] = useState([])
  const [chosen, setChosen] = useState(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { repository.listStudents().then(setStudents) }, [])

  async function submit(code) {
    try {
      await login(chosen.username, code, 'student')
      navigate('/student')
    } catch (e) {
      setError(e.message); setPin('')
    }
  }
  function press(d) {
    unlockAudio(); setError('')
    const next = (pin + d).slice(0, 4)
    setPin(next)
    if (next.length === 4) submit(next)
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link to="/" className="inline-flex min-h-[var(--min-touch)] items-center gap-2 text-lg font-bold text-sky-700"><ArrowLeft aria-hidden="true" /> Back</Link>
      {!chosen ? (
        <>
          <h1 className="mt-6 text-4xl font-extrabold">Hello! Who is learning today?</h1>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {students.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => setChosen(s)} className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-card bg-sky-100 p-4 text-2xl font-bold shadow-soft hover:bg-sky-50">
                  <span aria-hidden="true" className="text-6xl">{s.avatar}</span>{s.displayName}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h1 className="mt-6 text-4xl font-extrabold">Hi {chosen.displayName}! Tap your secret number.</h1>
          <p aria-live="polite" className="mt-4 text-3xl tracking-[0.5em]" aria-label={`${pin.length} of 4 digits entered`}>{'●'.repeat(pin.length)}{'○'.repeat(4 - pin.length)}</p>
          {error && <p role="alert" className="mt-3 rounded-card bg-coral-100 p-3 text-xl font-bold">{error}</p>}
          <div className="mt-6 grid max-w-sm grid-cols-3 gap-3">
            {[1,2,3,4,5,6,7,8,9].map((d) => (
              <button key={d} type="button" onClick={() => press(String(d))} className="min-h-20 rounded-card bg-white text-3xl font-bold shadow-soft border-4 border-sky-500 active:scale-95">{d}</button>
            ))}
            <button type="button" onClick={() => { setChosen(null); setPin(''); setError('') }} className="min-h-20 rounded-card text-lg font-bold text-ink-soft">Not me</button>
            <button type="button" onClick={() => press('0')} className="min-h-20 rounded-card bg-white text-3xl font-bold shadow-soft border-4 border-sky-500 active:scale-95">0</button>
            <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="min-h-20 rounded-card text-lg font-bold text-ink-soft">Delete</button>
          </div>
        </>
      )}
    </main>
  )
}
