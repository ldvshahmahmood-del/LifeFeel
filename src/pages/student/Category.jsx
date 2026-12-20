import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Play, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getStudentAttempts } from '../../services/progress/progressService'
import { activitiesIn, getCategory } from '../../modules'
import NotFound from '../NotFound'

export default function Category() {
  const { category } = useParams()
  const { user } = useAuth()
  const [done, setDone] = useState(new Set())
  const cat = getCategory(category)
  useEffect(() => { getStudentAttempts(user.id).then((a) => setDone(new Set(a.map((x) => x.activityId)))) }, [user.id])
  if (!cat) return <NotFound />
  return (
    <div className="flex flex-col gap-6">
      <Link to="/student" className="inline-flex min-h-[var(--min-touch)] items-center gap-2 text-lg font-bold text-sky-700"><ArrowLeft aria-hidden="true" /> Back</Link>
      <h1 className="text-4xl font-extrabold"><span aria-hidden="true">{cat.icon}</span> {cat.title}</h1>
      <ul className="flex flex-col gap-4">
        {activitiesIn(cat.id).map((a) => (
          <li key={a.id}>
            <Link to={`/student/play/${a.id}`} className="flex min-h-24 items-center justify-between gap-4 rounded-card bg-white p-5 shadow-soft border-4 border-sky-100 hover:border-sky-500">
              <span>
                <span className="block text-2xl font-bold">{a.title}</span>
                <span className="text-base text-ink-soft">{a.type === 'story' ? 'Story' : `${a.questions.length} questions`}</span>
              </span>
              {done.has(a.id) ? <span className="flex items-center gap-1 font-bold text-mint-700"><CheckCircle2 aria-hidden="true" /> Done</span> : <Play aria-hidden="true" size={32} className="text-sky-500" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
