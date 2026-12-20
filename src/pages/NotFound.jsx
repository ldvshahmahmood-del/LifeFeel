import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">We could not find that page</h1>
      <p className="mt-3 text-ink-soft">Let's go back to the start.</p>
      <Link to="/" className="mt-8 inline-flex min-h-[var(--min-touch)] items-center rounded-pill bg-sky-500 px-7 font-bold text-white">
        Go home
      </Link>
    </main>
  )
}
