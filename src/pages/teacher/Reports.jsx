import { useMemo } from 'react'
import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { useClassData } from '../../hooks/useClassData'
import { activities, CATEGORIES } from '../../modules'
import { filterAttempts, accuracyByCategory, pointsByDay, completionByActivity, reportRows, toCSV } from '../../services/reports/reportService'
import BarList from '../../components/charts/BarList'
import TrendChart from '../../components/charts/TrendChart'
import FilterBar, { useFilters } from '../../components/teacher/FilterBar'

export default function Reports() {
  const { data, error } = useClassData()
  const [filters, setFilters] = useFilters()
  const view = useMemo(() => {
    if (!data) return null
    const rows = filterAttempts(data.attempts, filters)
    const scope = filters.studentId ? [filters.studentId] : data.students.map((s) => s.id)
    return {
      rows, table: reportRows(rows, data.students, activities),
      byCat: accuracyByCategory(rows, CATEGORIES), trend: pointsByDay(rows),
      completion: completionByActivity(rows, activities.filter((a) => !filters.category || a.category === filters.category), scope),
    }
  }, [data, filters])
  if (error) return <p role="alert">{error}</p>
  if (!view) return <p role="status">Loading…</p>

  function download() {
    const blob = new Blob([toCSV(view.table)], { type: 'text/csv;charset=utf-8' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'ppdk-progress-report.csv' })
    a.click(); URL.revokeObjectURL(a.href)
  }
  const who = filters.studentId ? data.students.find((s) => s.id === filters.studentId)?.displayName : 'All students'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Progress report — {who}</h1>
        <div className="flex gap-2 print:hidden">
          <button type="button" onClick={download} disabled={!view.table.length} className="flex min-h-11 items-center gap-2 rounded-lg bg-indigo-teacher px-4 font-semibold text-white disabled:opacity-50"><Download size={18} aria-hidden="true" /> Download CSV</button>
          <button type="button" onClick={() => window.print()} className="flex min-h-11 items-center gap-2 rounded-lg border-2 border-indigo-teacher px-4 font-semibold text-indigo-teacher"><Printer size={18} aria-hidden="true" /> Print / save as PDF</button>
        </div>
      </div>
      <FilterBar students={data.students} filters={filters} onChange={setFilters} />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"><h2 className="mb-4 text-lg font-bold">Performance by category</h2>
          <BarList label="First-try accuracy by category" items={view.byCat.map((c) => ({ key: c.category, label: c.title, value: c.accuracy }))} /></section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"><h2 className="mb-4 text-lg font-bold">Historical progress</h2><TrendChart data={view.trend} /></section>
      </div>
      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-3 text-lg font-bold">Activity completion rates</h2>
        <BarList label="Completion rate by activity" items={view.completion.map((c) => ({ key: c.activityId, label: c.title, value: c.rate }))} />
      </section>
      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-3 text-lg font-bold">Attempts ({view.table.length})</h2>
        {view.table.length === 0 ? <p className="text-sm">No attempts match these filters.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead><tr>{['Date', 'Student', 'Activity', 'Score', 'First try', 'Data'].map((h) => <th key={h} scope="col" className="p-2">{h}</th>)}</tr></thead>
            <tbody>{view.table.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="p-2">{r.date}</td><td className="p-2">{r.student}</td><td className="p-2">{r.activity}</td><td className="p-2">{r.score}/{r.maxScore}</td><td className="p-2">{r.questions ? `${r.firstTry}/${r.questions}` : 'Story'}</td><td className="p-2">{r.sample ? 'Sample' : 'Recorded'}</td></tr>)}</tbody>
          </table></div>)}
      </section>
    </div>
  )
}
