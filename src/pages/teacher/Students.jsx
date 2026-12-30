import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useClassData } from '../../hooks/useClassData'
import { summarise } from '../../services/progress/progressService'
import { accuracyOf } from '../../services/reports/reportService'

export default function Students() {
  const { data, error } = useClassData()
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    if (!data) return []
    const term = q.trim().toLowerCase()
    return data.students
      .filter((s) => s.displayName.toLowerCase().includes(term))
      .map((s) => {
        const mine = data.attempts.filter((a) => a.studentId === s.id)
        const last = mine.map((a) => a.createdAt).sort().at(-1)
        return { s, sum: summarise(mine), acc: accuracyOf(mine), last: last?.slice(0, 10) ?? 'Never' }
      })
  }, [data, q])
  if (error) return <p role="alert">{error}</p>
  if (!data) return <p role="status">Loading…</p>
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold">Students</h1>
      <label className="relative max-w-sm">
        <span className="sr-only">Search students by name</span>
        <Search aria-hidden="true" size={18} className="absolute left-3 top-3.5 text-ink-soft" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="min-h-12 w-full rounded-lg border-2 border-slate-300 pl-10 pr-3" />
      </label>
      {rows.length === 0 ? <p>No student matches “{q}”.</p> : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100"><tr>{['Student', 'Points', 'Level', 'Activities done', 'First-try accuracy', 'Last active'].map((h) => <th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ s, sum, acc, last }) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <th scope="row" className="p-3"><Link className="inline-flex min-h-11 items-center font-bold text-indigo-teacher underline" to={`/teacher/students/${s.id}`}><span aria-hidden="true">{s.avatar} </span>{s.displayName}</Link></th>
                  <td className="p-3">{sum.totalPoints}</td><td className="p-3">{sum.level}</td>
                  <td className="p-3">{sum.completedActivities} / {sum.totalActivities}</td>
                  <td className="p-3">{acc == null ? 'n/a' : `${acc}%`}</td><td className="p-3">{last}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
