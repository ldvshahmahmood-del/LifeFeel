import { Link } from 'react-router-dom'
import { GraduationCap, Smile } from 'lucide-react'

// Entry screen: two clearly separated doors, one per actor (Assignment 1 §7).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-10 px-6 py-12">
      <header>
        <h1 className="text-4xl font-extrabold">PPDK Learning Platform</h1>
        <p className="mt-2 text-xl text-ink-soft">Learning together, one small step at a time.</p>
      </header>
      <div className="grid gap-6 sm:grid-cols-2">
        <Link to="/student/login" className="rounded-card bg-sky-100 p-8 shadow-soft hover:bg-sky-50">
          <Smile aria-hidden="true" size={48} className="text-sky-700" />
          <h2 className="mt-4 text-2xl font-bold">I am a student</h2>
          <p className="text-ink-soft">Let's learn and play.</p>
        </Link>
        <Link to="/teacher/login" className="rounded-card bg-lilac-100 p-8 shadow-soft hover:bg-white">
          <GraduationCap aria-hidden="true" size={48} className="text-indigo-teacher" />
          <h2 className="mt-4 text-2xl font-bold">I am a teacher</h2>
          <p className="text-ink-soft">Progress, rewards and reports.</p>
        </Link>
      </div>
    </main>
  )
}
