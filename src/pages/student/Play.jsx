import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Home, RotateCcw, PartyPopper } from 'lucide-react'
import Button from '../../components/common/Button'
import { activityTypes } from '../../components/activities/registry'
import { getActivity } from '../../modules'
import { completeActivity } from '../../services/activities/activityService'
import { useAuth } from '../../contexts/AuthContext'
import { usePrefs } from '../../contexts/PrefsContext'
import { playTone, speak, stopSpeaking } from '../../utils/audio'
import NotFound from '../NotFound'

export default function Play() {
  const { activityId } = useParams()
  const { user } = useAuth()
  const { prefs } = usePrefs()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  const activity = getActivity(activityId)
  if (!activity) return <NotFound />
  const Engine = activityTypes[activity.type]

  async function finish(payload) {
    stopSpeaking()
    try {
      const r = await completeActivity({ studentId: user.id, activity, ...payload })
      setResult(r)
      playTone('finish', prefs.soundEffects)
      speak('Well done! You finished.', prefs.audioInstructions)
    } catch {
      setError('We could not save that just now. Your work is safe, please try again.')
    }
  }

  if (result) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-5 text-center" aria-live="polite">
        <PartyPopper aria-hidden="true" size={72} className="text-butter-500" />
        <h1 className="text-4xl font-extrabold">Well done, {user.displayName}!</h1>
        <p className="text-2xl">You earned <strong>{result.attempt.score} points</strong>.</p>
        {result.pending && (
          <p role="status" className="rounded-card bg-sky-100 p-4 text-xl font-semibold">
            Saved on this device. We will send it as soon as the internet is back.
          </p>
        )}
        {result.newRewards.map((r) => (
          <p key={r.id} className="rounded-card bg-butter-100 p-4 text-2xl font-bold"><span aria-hidden="true">{r.icon}</span> New star: {r.title}!</p>
        ))}
        <div className="flex flex-wrap justify-center gap-4">
          <Button icon={RotateCcw} variant="soft" onClick={() => { setResult(null); setRound(round + 1) }}>Play again</Button>
          <Link to="/student" className="inline-flex min-h-[var(--min-touch)] items-center gap-3 rounded-pill bg-sky-500 px-7 text-lg font-bold text-white"><Home aria-hidden="true" /> Home</Link>
        </div>
      </section>
    )
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold">{activity.title}</h1>
        <p className="text-xl text-ink-soft">{activity.instructions}</p>
      </div>
      {error && <p role="alert" className="rounded-card bg-coral-100 p-4 text-xl font-bold">{error}</p>}
      <Engine key={round} activity={activity} prefs={prefs} onComplete={finish} />
    </div>
  )
}
