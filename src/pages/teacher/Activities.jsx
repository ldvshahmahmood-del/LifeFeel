import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useClassData } from '../../hooks/useClassData'
import { activities, CATEGORIES } from '../../modules'
import { completionByActivity } from '../../services/reports/reportService'
import { assignActivity } from '../../services/teacher/teacherService'

export default function Activities() {
  const { user } = useAuth()
  const { data, error } = useClassData()
  const [open, setOpen] = useState(null)
  const [notice, setNotice] = useState('')
  if (error) return <p role="alert">{error}</p>
  if (!data) return <p role="status">Loading…</p>
  const stats = completionByActivity(data.attempts, activities, data.students.map((s) => s.id))

  async function assign(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const ok = await assignActivity(user.id, f.get('student'), open.id, f.get('note'))
    const who = data.students.find((s) => s.id === f.get('student'))?.displayName
    setNotice(ok ? `${open.title} assigned to ${who}.` : `${who} already has ${open.title} assigned.`)
    setOpen(null)
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold">Activities</h1>
      {notice && <p role="status" className="rounded-lg bg-mint-100 p-3 font-semibold">{notice}</p>}
      {CATEGORIES.map((c) => (
        <section key={c.id} aria-labelledby={`h-${c.id}`}>
          <h2 id={`h-${c.id}`} className="mb-2 text-lg font-bold"><span aria-hidden="true">{c.icon}</span> {c.title}</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {activities.filter((a) => a.category === c.id).map((a) => {
              const st = stats.find((s) => s.activityId === a.id)
              return (
                <li key={a.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <h3 className="font-bold">{a.title} <span className="text-sm font-normal text-ink-soft">· {a.type === 'story' ? `${a.pages.length} pages` : `${a.questions.length} questions`} · level {a.level}</span></h3>
                  <p className="text-sm text-ink-soft">{a.instructions}</p>
                  <p className="mt-2 text-sm">Completed by <strong>{st.completed} of {st.of}</strong> students ({st.rate}%){st.accuracy != null && <> · first-try accuracy {st.accuracy}%</>}</p>
                  <button type="button" onClick={() => setOpen(a)} className="mt-3 min-h-11 rounded-lg bg-indigo-teacher px-4 font-semibold text-white">Assign to a student</button>
                </li>)
            })}
          </ul>
        </section>
      ))}
      {open && (
        <div role="dialog" aria-modal="true" aria-labelledby="dlg-t" className="fixed inset-0 z-10 grid place-items-center bg-black/40 p-4">
          <form onSubmit={assign} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 id="dlg-t" className="text-xl font-bold">Assign “{open.title}”</h2>
            <label className="mt-4 flex flex-col font-semibold">Student
              <select name="student" required className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal">{data.students.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}</select></label>
            <label className="mt-3 flex flex-col font-semibold">Note (optional)
              <input name="note" maxLength={200} className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal" /></label>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(null)} className="min-h-11 rounded-lg px-4 font-semibold">Cancel</button>
              <button type="submit" className="min-h-11 rounded-lg bg-indigo-teacher px-4 font-semibold text-white">Assign</button>
            </div>
          </form>
        </div>)}
    </div>
  )
}
