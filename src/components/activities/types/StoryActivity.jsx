import { useEffect, useRef, useState } from 'react'
import { Volume2, ArrowRight, ArrowLeft } from 'lucide-react'
import Button from '../../common/Button'
import Visual from '../Visual'
import { speak, unlockAudio } from '../../../utils/audio'

export const type = 'story'

// "Learn Stories" (FR-03): picture + text + audio, one page at a time.
export default function StoryActivity({ activity, prefs, onComplete }) {
  const [page, setPage] = useState(0)
  const startedAt = useRef(Date.now())
  const p = activity.pages[page]
  const last = page === activity.pages.length - 1

  useEffect(() => { speak(p.text, prefs.audioInstructions) }, [p, prefs.audioInstructions])

  return (
    <section aria-labelledby="story-text" className="mx-auto flex max-w-3xl flex-col items-center gap-6">
      <p className="text-lg font-semibold text-ink-soft">Page {page + 1} of {activity.pages.length}</p>
      <div className="flex min-h-48 w-full items-center justify-center rounded-card bg-butter-100 p-6 shadow-soft"><Visual visual={p.visual} /></div>
      <p id="story-text" className="text-center text-3xl font-semibold leading-snug">{p.text}</p>
      <Button variant="soft" icon={Volume2} onClick={() => { unlockAudio(); speak(p.text, true) }}>Listen again</Button>
      <div className="flex gap-4">
        {page > 0 && <Button variant="ghost" icon={ArrowLeft} onClick={() => setPage(page - 1)}>Back</Button>}
        <Button variant="success" icon={ArrowRight} onClick={() => (last ? onComplete({ answers: [], durationMs: Date.now() - startedAt.current }) : setPage(page + 1))}>
          {last ? 'The end' : 'Next'}
        </Button>
      </div>
    </section>
  )
}
