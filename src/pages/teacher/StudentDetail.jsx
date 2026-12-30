import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getStudentDetail, unassignActivity, grantRewardManually } from '../../services/teacher/teacherService'
import { CATEGORIES, activities } from '../../modules'
import BarList from '../../components/charts/BarList'

export default function StudentDetail() {
  const { studentId } = useParams()
  const { user } = useAuth()
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(() => getStudentDetail(user.id, studentId).then(setD).catch((e) => setError(e.message)), [user.id, studentId])
  useEffect(() => { load() }, [load])

  if (error) return <div><p role="alert" className="rounded-lg bg-coral-100 p-4 font-semibold">{error}</p><Link to="/teacher/students" className="mt-4 inline-block underline">Back to students</Link></div>
  if (!d) return <p role="status">Loading…</p>
  const title = (id) => activities.find((a) => a.id === id)?.title ?? id
  const catTitle = (id) => CATEGORIES.find((c) => c.id === id)?.title ?? id

  return (
    <div className="flex flex-col gap-6">
      <Link to="/teacher/students" className="inline-flex min-h-11 items-center gap-2 font-semibold text-indigo-teacher"><ArrowLeft aria-hidden="true" size={18} /> All students</Link>
      <h1 className="text-3xl font-extrabold"><span aria-hidden="true">{d.student.avatar}</span> {d.student.displayName}</h1>
      <p className="text-ink-soft">{d.totalPoints} points · Level {d.level} · {d.completedActivities} of {d.totalActivities} activities done · first-try accuracy {d.accuracy == null ? 'n/a' : `${d.accuracy}%`}</p>
      {notice && <p role="status" className="rounded-lg bg-mint-100 p-3 font-semibold">{notice}</p>}

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-4 text-lg font-bold">Progress by category (activities completed)</h2>
        <BarList label="Completion by category" items={d.byCategory.map((c) => ({ key: c.category, label: catTitle(c.category), value: c.total ? Math.round((c.completed / c.total) * 100) : 0 }))} />
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-3 text-lg font-bold">Activity history</h2>
        {d.attempts.length === 0 ? <p className="text-sm">No attempts yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead><tr>{['Date', 'Activity', 'Category', 'Score', 'First try', 'Data'].map((h) => <th key={h} scope="col" className="p-2">{h}</th>)}</tr></thead>
            <tbody>{[...d.attempts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => (
              <tr key={a.id} className="border-t border-slate-100"><td className="p-2">{a.createdAt.slice(0, 10)}</td><td className="p-2">{title(a.activityId)}</td><td className="p-2">{catTitle(a.category)}</td>
                <td className="p-2">{a.score}/{a.maxScore}</td><td className="p-2">{a.totalQuestions ? `${a.firstTryCorrect}/${a.totalQuestions}` : 'Story'}</td><td className="p-2">{a.isSample ? 'Sample' : 'Recorded'}{!a.synced && ' · waiting to sync'}</td></tr>))}</tbody>
          </table></div>)}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 text-lg font-bold">Assigned activities</h2>
          {d.assignments.length === 0 ? <p className="text-sm">None yet. Assign one from the <Link className="underline" to="/teacher/activities">Activities</Link> page.</p> : (
            <ul className="flex flex-col gap-2">{d.assignments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 text-sm"><span>{title(a.activityId)}{a.note && <em className="text-ink-soft"> — {a.note}</em>}</span>
                <button type="button" aria-label={`Remove ${title(a.activityId)}`} className="grid size-11 place-items-center rounded-lg hover:bg-slate-100" onClick={async () => { await unassignActivity(user.id, a); load() }}><Trash2 size={18} aria-hidden="true" /></button></li>))}</ul>)}
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 text-lg font-bold">Rewards</h2>
          <ul className="flex flex-col gap-2">{d.rewards.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
              <span><span aria-hidden="true">{r.icon}</span> {r.title} <span className="text-ink-soft">({r.condition.type === 'points' ? `${r.condition.value} pts` : `${r.condition.value} activities`})</span></span>
              {r.owned ? <span className="font-bold text-mint-700">Earned</span> : (
                <button type="button" className="min-h-11 rounded-lg border-2 border-indigo-teacher px-3 font-semibold text-indigo-teacher" onClick={async () => { await grantRewardManually(user.id, studentId, r.id); setNotice(`${r.title} awarded to ${d.student.displayName}.`); load() }}>Award</button>)}
            </li>))}</ul>
          <h3 className="mt-5 font-bold">Reward history</h3>
          {d.rewardHistory.length === 0 ? <p className="text-sm">No rewards yet.</p> : <ul className="text-sm">{d.rewardHistory.map((h) => <li key={h.rewardId}>{h.awardedAt.slice(0, 10)} — {h.reward?.title}{h.isSample && ' (sample)'}</li>)}</ul>}
        </section>
      </div>
    </div>
  )
}
