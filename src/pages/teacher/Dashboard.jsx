import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useClassData } from '../../hooks/useClassData'
import { CATEGORIES, activities } from '../../modules'
import { filterAttempts, dashboardStats, accuracyByCategory, pointsByDay, attentionList } from '../../services/reports/reportService'
import BarList from '../../components/charts/BarList'
import TrendChart from '../../components/charts/TrendChart'
import FilterBar, { useFilters } from '../../components/teacher/FilterBar'

const Tile = ({ label, value, hint }) => (
  <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
    <p className="text-sm font-semibold text-ink-soft">{label}</p>
    <p className="text-3xl font-extrabold">{value}</p>
    {hint && <p className="text-xs text-ink-soft">{hint}</p>}
  </div>
)

export default function Dashboard() {
  const { data, error } = useClassData()
  const [filters, setFilters] = useFilters()
  const view = useMemo(() => {
    if (!data) return null
    const rows = filterAttempts(data.attempts, filters)
    const scope = filters.studentId ? data.students.filter((s) => s.id === filters.studentId) : data.students
    const title = new Map(activities.map((a) => [a.id, a.title]))
    return {
      stats: dashboardStats(scope, rows),
      byCat: accuracyByCategory(rows, CATEGORIES),
      trend: pointsByDay(rows),
      recent: [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
        .map((a) => ({ ...a, student: data.students.find((s) => s.id === a.studentId)?.displayName, title: title.get(a.activityId) })),
      attention: attentionList(scope, filterAttempts(data.attempts, { includeSample: filters.includeSample })),
      sampleCount: rows.filter((a) => a.isSample).length, total: rows.length,
    }
  }, [data, filters])

  if (error) return <p role="alert">{error}</p>
  if (!view) return <p role="status">Loading…</p>
  const { stats } = view
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Class overview</h1>
      <FilterBar students={data.students} filters={filters} onChange={setFilters} />
      {view.sampleCount > 0 && (
        <p className="rounded-lg bg-butter-100 p-3 text-sm font-semibold">
          {view.sampleCount} of {view.total} records shown are SAMPLE data (fictional, pre-loaded). Untick "Include sample data" to see only attempts recorded in this app.
        </p>
      )}
      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Registered students" value={stats.totalStudents} />
        <Tile label="Active (last 7 days)" value={stats.activeStudents} />
        <Tile label="Completed activities" value={stats.completedActivities} />
        <Tile label="Average first-try accuracy" value={stats.averageAccuracy == null ? 'n/a' : `${stats.averageAccuracy}%`} hint="Correct on the first choice" />
      </section>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-4 text-lg font-bold">Accuracy by category</h2>
          <BarList label="First-try accuracy by category" items={view.byCat.map((c) => ({ key: c.category, label: c.title, value: c.accuracy }))} />
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-4 text-lg font-bold">Points earned over time</h2>
          <TrendChart data={view.trend} />
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 text-lg font-bold">Recent activity</h2>
          {view.recent.length === 0 ? <p className="text-sm text-ink-soft">Nothing recorded for these filters.</p> : (
            <ul className="divide-y divide-slate-100">
              {view.recent.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <span><strong>{a.student}</strong> finished {a.title}{a.isSample && <span className="ml-2 rounded bg-butter-100 px-2 text-xs font-bold">Sample</span>}</span>
                  <span className="text-ink-soft">{a.createdAt.slice(0, 10)} · {a.score}/{a.maxScore} pts</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 text-lg font-bold">Students who may need extra attention</h2>
          {view.attention.length === 0 ? <p className="text-sm">Everyone is on track.</p> : (
            <ul className="flex flex-col gap-3">
              {view.attention.map(({ student, reasons }) => (
                <li key={student.id} className="rounded-lg bg-coral-100 p-3 text-sm">
                  <Link to={`/teacher/students/${student.id}`} className="inline-flex min-h-11 items-center font-bold underline">{student.displayName}</Link>
                  <ul className="list-disc pl-5">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
