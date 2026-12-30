// Horizontal bars with the value printed as text (no colour-only encoding).
export default function BarList({ items, label }) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.key} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-sm">
          <span className="font-semibold">{i.label}</span>
          <span className="h-4 rounded-pill bg-slate-100" aria-hidden="true">
            <span className="block h-4 rounded-pill bg-indigo-teacher" style={{ width: `${i.value ?? 0}%` }} />
          </span>
          <span className="text-right font-bold">{i.value == null ? 'n/a' : `${i.value}%`}</span>
        </li>
      ))}
    </ul>
  )
}
