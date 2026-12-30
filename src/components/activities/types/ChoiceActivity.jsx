import { useEffect, useRef, useState } from 'react'
import { Volume2, Check, RotateCcw, ArrowRight } from 'lucide-react'
import Button from '../../common/Button'
import Visual from '../Visual'
import { checkAnswer } from '../../../services/activities/scoring'
import { speak, playTone, unlockAudio } from '../../../utils/audio'
import { startInteraction, endInteraction } from '../../../utils/latency'

export const type = 'choice'

// Multiple-choice engine used by every category (emotion matching, counting, letters, shapes...).
// Incorrect answers are never punished: gentle message, option stays available, try again.
export default function ChoiceActivity({ activity, prefs, onComplete }) {
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState('idle') // idle | retry | correct
  const [wrong, setWrong] = useState(new Set())
  const [picked, setPicked] = useState(null)
  const [tries, setTries] = useState(0)
  const answers = useRef([])
  const startedAt = useRef(Date.now())
  const q = activity.questions[index]
  const last = index === activity.questions.length - 1

  const headingRef = useRef(null)
  const firstRender = useRef(true)
  useEffect(() => { speak(q.prompt, prefs.audioInstructions) }, [q, prefs.audioInstructions])
  // After "Next" the focused button disappears; move focus to the new question so keyboard and
  // screen-reader users do not lose their place.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    headingRef.current?.focus()
  }, [index])
  useEffect(() => { if (status !== 'idle') endInteraction(status) }, [status])

  function choose(option, event) {
    if (status === 'correct' || wrong.has(option.id)) return
    startInteraction(event)
    unlockAudio()
    const nextTries = tries + 1
    setTries(nextTries)
    setPicked(option.id)
    if (checkAnswer(q, option.id)) {
      answers.current.push({ questionId: q.id, selectedOptionId: option.id, tries: nextTries })
      setStatus('correct')
      playTone('correct', prefs.soundEffects)
    } else {
      setWrong((w) => new Set(w).add(option.id))
      setStatus('retry')
      playTone('retry', prefs.soundEffects)
    }
  }

  function next() {
    if (last) {
      onComplete({ answers: answers.current, durationMs: Date.now() - startedAt.current })
      return
    }
    setIndex(index + 1); setStatus('idle'); setWrong(new Set()); setPicked(null); setTries(0)
  }

  return (
    <section aria-labelledby="q-title" className="mx-auto flex w-full min-w-0 max-w-3xl flex-col items-center gap-6">
      <p className="text-lg font-semibold text-ink-soft">Question {index + 1} of {activity.questions.length}</p>
      <div className="flex min-h-40 items-center justify-center rounded-card bg-sky-50 p-6 shadow-soft w-full"><Visual visual={q.visual} /></div>
      <h2 id="q-title" ref={headingRef} tabIndex={-1} className="break-words text-center text-3xl font-bold outline-none">{q.prompt}</h2>
      <Button variant="soft" icon={Volume2} onClick={() => { unlockAudio(); speak(q.prompt, true) }}>Listen again</Button>

      <ul className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3">
        {q.options.map((o) => {
          const isWrong = wrong.has(o.id)
          const isRight = status === 'correct' && o.id === q.answer
          return (
            <li key={o.id} className="min-w-0">
              <button
                type="button"
                onClick={(e) => choose(o, e)}
                // aria-disabled (not `disabled`) so keyboard focus is not thrown away after a wrong answer
                aria-disabled={isWrong || status === 'correct'}
                aria-pressed={picked === o.id}
                className={`flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-card border-4 p-4 text-2xl font-bold transition-transform active:scale-95 ${
                  isRight ? 'border-mint-500 bg-mint-100' : isWrong ? 'border-dashed border-ink-soft bg-white opacity-60' : 'border-sky-500 bg-white hover:bg-sky-50'}`}
              >
                {o.visual && <Visual visual={o.visual} size="sm" />}
                <span>{o.label}</span>
                {isRight && <span className="flex items-center gap-1 text-mint-700"><Check aria-hidden="true" /> That's it!</span>}
                {isWrong && <span className="flex items-center gap-1 text-base text-ink-soft"><RotateCcw aria-hidden="true" size={18} /> Try another</span>}
              </button>
            </li>
          )
        })}
      </ul>

      <div role="status" aria-live="polite" className="min-h-16 text-center text-2xl font-bold">
        {status === 'retry' && <span className="text-sky-700">Not quite yet. Look again, you can do it!</span>}
        {status === 'correct' && <span className="text-mint-700">Great job! +10 points</span>}
      </div>
      {status === 'correct' && (
        <Button variant="success" icon={ArrowRight} onClick={next} autoFocus>{last ? 'Finish' : 'Next'}</Button>
      )}
    </section>
  )
}
