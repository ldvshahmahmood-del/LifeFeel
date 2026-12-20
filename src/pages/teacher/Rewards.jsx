import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { repository } from '../../repositories'
import { saveRewardDefinition, reevaluateClassRewards } from '../../services/teacher/teacherService'

export default function Rewards() {
  const { user } = useAuth()
  const [rewards, setRewards] = useState([])
  const [owned, setOwned] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = async () => { setRewards(await repository.listRewards()); setOwned(await repository.listStudentRewards()) }
  useEffect(() => { load() }, [])

  async function add(e) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form))
    setError(''); setNotice('')
    try {
      const r = await saveRewardDefinition(user.id, f)
      const n = await reevaluateClassRewards(user.id)
      setNotice(`“${r.title}” added.${n ? ` ${n} student(s) already qualified and received it.` : ''}`)
      form.reset(); load()
    } catch (err) { setError(err.message) }
  }
  const count = (id) => owned.filter((o) => o.rewardId === id).length

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Rewards</h1>
      <section aria-labelledby="cat-h" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 id="cat-h" className="mb-3 text-lg font-bold">Reward catalogue</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {rewards.map((r) => (
            <li key={r.id} className="flex gap-3 rounded-lg bg-slate-50 p-3">
              <span aria-hidden="true" className="text-3xl">{r.icon}</span>
              <div className="text-sm"><p className="font-bold">{r.title}</p><p className="text-ink-soft">{r.description}</p>
                <p>Unlocks at <strong>{r.condition.value} {r.condition.type === 'points' ? 'points' : 'completed activities'}</strong> · earned {count(r.id)} time(s)</p></div>
            </li>))}
        </ul>
      </section>
      <section aria-labelledby="new-h" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 id="new-h" className="mb-3 text-lg font-bold">Add a reward</h2>
        <form onSubmit={add} className="grid max-w-xl gap-3" noValidate>
          <label className="flex flex-col font-semibold">Title<input name="title" maxLength={40} required className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal" /></label>
          <label className="flex flex-col font-semibold">Description<input name="description" maxLength={120} className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal" /></label>
          <label className="flex flex-col font-semibold">Icon (one emoji)<input name="icon" maxLength={4} defaultValue="🏅" className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal" /></label>
          <label className="flex flex-col font-semibold">Points required<input name="value" type="number" min="1" max="10000" required className="min-h-12 rounded-lg border-2 border-slate-300 px-2 font-normal" /></label>
          {error && <p role="alert" className="rounded-lg bg-coral-100 p-3 font-semibold">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-mint-100 p-3 font-semibold">{notice}</p>}
          <button type="submit" className="min-h-12 rounded-lg bg-indigo-teacher px-4 font-semibold text-white">Add reward</button>
        </form>
      </section>
    </div>
  )
}
