import { usePrefs } from '../../contexts/PrefsContext'

const OPTIONS = [
  ['audioInstructions', 'Read questions out loud', 'The computer speaks the question for you.'],
  ['soundEffects', 'Sound effects', 'Short happy and gentle sounds after you answer.'],
  ['reducedMotion', 'Calm screen (less movement)', 'Turns off animations.'],
  ['highContrast', 'Strong colours (high contrast)', 'Makes text darker and easier to see.'],
  ['largeText', 'Bigger words', 'Makes all text larger.'],
]

export default function Settings() {
  const { prefs, update } = usePrefs()
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-4xl font-extrabold">Settings</h1>
      <ul className="flex flex-col gap-4">
        {OPTIONS.map(([key, label, help]) => (
          <li key={key} className="rounded-card bg-white p-5 shadow-soft border-2 border-sky-100">
            <label className="flex min-h-[var(--min-touch)] cursor-pointer items-center justify-between gap-4">
              <span><span className="block text-2xl font-bold">{label}</span><span className="text-ink-soft">{help}</span></span>
              <input type="checkbox" role="switch" checked={prefs[key]} onChange={(e) => update({ [key]: e.target.checked })} className="size-10 shrink-0 accent-sky-500" />
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
