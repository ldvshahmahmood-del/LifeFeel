import { WifiOff, CloudUpload, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useSyncStatus } from '../../hooks/useSyncStatus'
import { isDemoMode } from '../../repositories'

// Polite live region: tells the user (kindly, for children) whether work is safe, waiting or sent.
export default function ConnectionBanner({ audience }) {
  const { online, syncing, pending, failed, lastSyncedAt, syncNow, retryFailed } = useSyncStatus()
  const kid = audience === 'student'
  let tone = null, icon = null, text = null, action = null

  if (failed > 0) {
    tone = 'bg-coral-100'; icon = <AlertTriangle aria-hidden="true" />
    text = kid ? 'Some of your work could not be sent. A grown-up can help.' : `${failed} result(s) were rejected by the server and are kept on this device.`
    action = !kid && <button type="button" onClick={retryFailed} className="min-h-11 rounded-lg border-2 border-ink px-3 font-semibold">Retry</button>
  } else if (!online) {
    tone = 'bg-butter-100'; icon = <WifiOff aria-hidden="true" />
    text = kid
      ? (pending ? `No internet. Your work is safe here. ${pending} to send later.` : 'No internet. You can keep learning. Your work will be saved here.')
      : `Offline. ${pending} result(s) waiting to send.`
  } else if (syncing || pending > 0) {
    tone = 'bg-sky-100'; icon = <CloudUpload aria-hidden="true" />
    text = kid ? 'Sending your work…' : `Sending ${pending} result(s)…`
    action = pending > 0 && !syncing && <button type="button" onClick={syncNow} className="min-h-11 rounded-lg border-2 border-ink px-3 font-semibold">Send now</button>
  } else if (lastSyncedAt && Date.now() - lastSyncedAt < 8000) {
    tone = 'bg-mint-100'; icon = <CheckCircle2 aria-hidden="true" />
    text = kid ? 'All your work is saved!' : 'All results are saved.'
  }

  return (
    <div role="status" aria-live="polite" data-testid="connection-banner" data-online={online} data-pending={pending}>
      {text && (
        <div className={`mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 text-lg font-semibold ${tone} ${kid ? '' : 'rounded-lg print:hidden'}`}>
          {icon}<span>{text}</span>{action}
          {isDemoMode && !kid && <span className="text-sm font-normal text-ink-soft">(demo mode: connectivity simulated from the browser's online state)</span>}
        </div>
      )}
    </div>
  )
}
