// Points earned per day. SVG bars plus an equivalent hidden table for screen readers.
export default function TrendChart({ data, label = 'Points per day' }) {
  if (!data.length) return <p className="text-sm text-ink-soft">No activity in this range.</p>
  const max = Math.max(...data.map((d) => d.points), 1)
  const w = 44, h = 140
  return (
    <figure>
      <svg role="img" aria-label={label} viewBox={`0 0 ${data.length * w + 10} ${h + 36}`} className="w-full max-w-2xl">
        {data.map((d, i) => {
          const bh = Math.max(2, (d.points / max) * h)
          return (
            <g key={d.date} transform={`translate(${i * w + 10},0)`}>
              <rect x="4" y={h - bh + 16} width="28" height={bh} rx="6" fill="#4757c9" />
              <text x="18" y={h - bh + 11} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f2a37">{d.points}</text>
              <text x="18" y={h + 32} textAnchor="middle" fontSize="10" fill="#4b5a6b">{d.date.slice(5)}</text>
            </g>
          )
        })}
      </svg>
      <table className="sr-only"><caption>{label}</caption><thead><tr><th>Date</th><th>Points</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.points}</td></tr>)}</tbody></table>
    </figure>
  )
}
