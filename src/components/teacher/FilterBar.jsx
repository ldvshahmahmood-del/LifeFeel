import { useState } from 'react'
import { CATEGORIES } from '../../modules'

export const useFilters = () => useState({ studentId: '', category: '', from: '', to: '', includeSample: true })

const field = 'min-h-11 rounded-lg border-2 border-slate-300 bg-white px-2 text-sm'

export default function FilterBar({ students, filters, onChange }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  return (
    <form aria-label="Filters" className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 print:hidden" onSubmit={(e) => e.preventDefault()}>
      <label className="flex flex-col text-sm font-semibold">Student
        <select className={field} value={filters.studentId} onChange={set('studentId')}>
          <option value="">All students</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}
        </select>
      </label>
      <label className="flex flex-col text-sm font-semibold">Category
        <select className={field} value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </label>
      <label className="flex flex-col text-sm font-semibold">From<input type="date" className={field} value={filters.from} onChange={set('from')} /></label>
      <label className="flex flex-col text-sm font-semibold">To<input type="date" className={field} value={filters.to} onChange={set('to')} /></label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="size-5" checked={filters.includeSample} onChange={set('includeSample')} /> Include sample data
      </label>
    </form>
  )
}
