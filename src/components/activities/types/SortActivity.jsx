import { useEffect, useRef, useState } from 'react'
import { Volume2, ArrowRight, Check } from 'lucide-react'
import Button from '../../common/Button'
import Visual from '../Visual'
import { checkAnswer } from '../../../services/activities/scoring'
import { speak, playTone, unlockAudio } from '../../../utils/audio'
import { startInteraction, endInteraction } from '../../../utils/latency'

export const type = 'sort'

// "Sorting" activity: one item at a time, the child taps the bin it belongs in.
// Uses the same question/answer data shape and the same attempt format as every other type,
// so scoring, storage, sync and reports work without any change.
export default function SortActivity({ activity, prefs, onComplete }) {
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState('idle')
  const [wrong, setWrong] = useState(new Set())
  const [tries, setTries] = useState(0)
  const answers = useRef([])
  const startedAt = useRef(Date.now())
  const heading = useRef(null)
  const first = useRef(true)
  const q = activity.questions[index]
  const last = index === activity.questions.length - 1

  useEffect(() => { speak(q.prompt, prefs.audioInstructions) }, [q, prefs.audioInstructions])
  useEffect(() => { if (status !== 'idle') endInteraction(status) }, [status])
  useEffect(() => { if (first.current) { first.current = false; return } heading.current?.focus() }, [index])

  function drop(bin, event) {
    if (status === 'correct' || wrong.has(bin.id)) return
    startInteraction(event); unlockAudio()
    const n = tries + 1
    setTries(n)
    if (checkAnswer(q, bin.id)) {
      answers.current.push({ questionId: q.id, selectedOptionId: bin.id, tries: n })
      setStatus('correct'); playTone('correct', prefs.soundEffects)
    } else {
      setWrong((w) => new Set(w).add(bin.id)); setStatus('retry'); playTone('retry', prefs.soundEffects)
    }
  }
  function next() {
    if (last) return onComplete({ answers: answers.current, durationMs: Date.now() - startedAt.current })
    setIndex(index + 1); setStatus('idle'); setWrong(new Set()); setTries(0)
  }

  return (
    <section aria-labelledby="sort-q" className="mx-auto flex w-full min-w-0 max-w-3xl flex-col items-center gap-6">
      <p className="text-lg font-semibold text-ink-soft">Animal {index + 1} of {activity.questions.length}</p>
      <div className="flex min-h-40 w-full items-center justify-center rounded-card bg-lilac-100 p-6 shadow-soft"><Visual visual={q.visual} /></div>
      <h2 id="sort-q" ref={heading} tabIndex={-1} className="text-center text-3xl font-bold outline-none">{q.prompt}</h2>
      <Button variant="soft" icon={Volume2} onClick={() => { unlockAudio(); speak(q.prompt, true) }}>Listen again</Button>
      <ul className="grid w-full grid-cols-2 gap-4">
        {q.options.map((bin) => {
          const isWrong = wrong.has(bin.id), isRight = status === 'correct' && bin.id === q.answer
          return (
            <li key={bin.id} className="min-w-0">
              <button type="button" onClick={(e) => drop(bin, e)} aria-disabled={isWrong || status === 'correct'}
                className={`flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-card border-4 p-4 text-3xl font-bold ${isRight ? 'border-mint-500 bg-mint-100' : isWrong ? 'border-dashed border-ink-soft opacity-60' : 'border-sky-500 bg-white hover:bg-sky-50'}`}>
                <Visual visual={bin.visual} size="sm" /><span>{bin.label}</span>
                {isRight && <span className="flex items-center gap-1 text-lg text-mint-700"><Check aria-hidden="true" /> It belongs here!</span>}
                {isWrong && <span className="text-base text-ink-soft">Try the other place</span>}
              </button>
            </li>
          )
        })}
      </ul>
      <div role="status" aria-live="polite" className="min-h-16 text-center text-2xl font-bold">
        {status === 'retry' && <span className="text-sky-700">Not quite yet. Think again, you can do it!</span>}
        {status === 'correct' && <span className="text-mint-700">Great job! +10 points</span>}
      </div>
      {status === 'correct' && <Button variant="success" icon={ArrowRight} onClick={next} autoFocus>{last ? 'Finish' : 'Next'}</Button>}
    </section>
  )
}
