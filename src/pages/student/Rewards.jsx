import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getStudentRewards } from '../../services/rewards/rewardService'

// Students see only THEIR OWN earned stars (Assignment 1: reward management is teacher-only).
export default function Rewards() {
  const { user } = useAuth()
  const [items, setItems] = useState(null)
  useEffect(() => { getStudentRewards(user.id).then(setItems) }, [user.id])
  if (!items) return <p role="status">Loading…</p>
  const earned = items.filter((i) => i.unlocked)
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-4xl font-extrabold">My stars ⭐</h1>
      {earned.length === 0 && <p className="text-xl">No stars yet. Finish an activity to win your first one!</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((r) => (
          <li key={r.id} className={`flex items-center gap-4 rounded-card p-5 shadow-soft ${r.unlocked ? 'bg-butter-100' : 'bg-white border-2 border-dashed border-ink-soft'}`}>
            <span aria-hidden="true" className={`text-5xl ${r.unlocked ? '' : 'grayscale opacity-50'}`}>{r.icon}</span>
            <div>
              <h2 className="text-2xl font-bold">{r.title}</h2>
              <p className="text-ink-soft">{r.unlocked ? 'You won this star!' : <span className="flex items-center gap-1"><Lock size={16} aria-hidden="true" /> Keep learning to unlock</span>}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
