import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, Trophy, CheckCircle2, Play } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getStudentProgress, POINTS_PER_LEVEL } from '../../services/progress/progressService'
import { CATEGORIES } from '../../modules'

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  useEffect(() => { getStudentProgress(user.id).then(setData) }, [user.id])
  if (!data) return <p role="status" className="text-xl">Loading…</p>
  const next = data.recommended[0]

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-card bg-sky-100 p-6 shadow-soft">
        <h1 className="text-4xl font-extrabold">Hello, {user.displayName}! 👋</h1>
        <p className="mt-1 text-xl text-ink-soft">Ready to learn something new?</p>
        <div className="mt-5 flex flex-wrap gap-4 text-xl font-bold">
          <span className="flex items-center gap-2 rounded-pill bg-white px-5 py-2"><Star aria-hidden="true" className="text-butter-500" /> {data.totalPoints} points</span>
          <span className="flex items-center gap-2 rounded-pill bg-white px-5 py-2"><Trophy aria-hidden="true" className="text-lilac-500" /> Level {data.level}</span>
          <span className="flex items-center gap-2 rounded-pill bg-white px-5 py-2"><CheckCircle2 aria-hidden="true" className="text-mint-500" /> {data.completedActivities} done</span>
        </div>
        <div className="mt-4" role="progressbar" aria-label="Progress to next level" aria-valuemin={0} aria-valuemax={POINTS_PER_LEVEL} aria-valuenow={data.levelProgress}>
          <div className="h-4 rounded-pill bg-white"><div className="h-4 rounded-pill bg-sky-500" style={{ width: `${(data.levelProgress / POINTS_PER_LEVEL) * 100}%` }} /></div>
          <p className="mt-1 text-base text-ink-soft">{POINTS_PER_LEVEL - data.levelProgress} points to level {data.level + 1}</p>
        </div>
      </section>

      <section aria-labelledby="next-h">
        <h2 id="next-h" className="text-2xl font-bold">Try this next</h2>
        {next ? (
          <div className="mt-3 flex flex-col gap-3">
            {data.recommended.map((a, i) => (
              <Link key={a.id} to={`/student/play/${a.id}`} className={`flex min-h-[var(--min-touch)] items-center justify-between gap-3 rounded-card p-5 text-xl font-bold shadow-soft ${i === 0 ? 'bg-mint-100' : 'bg-white border-2 border-sky-100'}`}>
                <span>{a.title}{a.assigned && <span className="ml-3 rounded-pill bg-butter-100 px-3 py-1 text-base">From your teacher</span>}</span><Play aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : <p className="mt-3 text-xl">You finished everything! Play any activity again below.</p>}
      </section>

      <section aria-labelledby="cat-h">
        <h2 id="cat-h" className="text-2xl font-bold">Choose what to learn</h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const p = data.byCategory.find((b) => b.category === c.id)
            return (
              <li key={c.id}>
                <Link to={`/student/learn/${c.id}`} className={`flex min-h-36 flex-col justify-between rounded-card p-5 shadow-soft ${c.tint}`}>
                  <span aria-hidden="true" className="text-5xl">{c.icon}</span>
                  <span className="text-2xl font-bold">{c.title}</span>
                  <span className="text-base font-semibold text-ink-soft">{p.completed} of {p.total} done</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
