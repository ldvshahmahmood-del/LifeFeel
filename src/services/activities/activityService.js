import { buildAttempt } from './scoring'
import { outbox, syncEngine } from '../../offline'

// Called once when a student finishes an activity.
// 1. The attempt is written to the durable local outbox FIRST (survives Wi-Fi loss, reload, closed tab).
// 2. We then try to sync. If the network is down the child still sees success; `pending: true` tells the UI
//    the result is safe on this device and will be sent automatically later.
export async function completeActivity({ studentId, activity, answers, durationMs }) {
  const attempt = buildAttempt({ studentId, activity, answers, durationMs })
  await outbox.enqueue(attempt)
  await syncEngine.refreshCounts()
  const result = await syncEngine.flush()
  const done = result.synced.find((s) => s.id === attempt.id)
  return { attempt: done?.attempt ?? attempt, newRewards: done?.newRewards ?? [], pending: !done }
}
