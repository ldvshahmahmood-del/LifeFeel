// Original SVG faces for the five LifeFeel emotions. Every face also gets a text label
// wherever it is used, so meaning never depends on colour alone.
const FACES = {
  happy:   { bg: '#fff2c9', mouth: 'M30 62 Q50 82 70 62', brows: null, extra: null },
  sad:     { bg: '#d9ebfa', mouth: 'M32 72 Q50 56 68 72', brows: 'sad', extra: 'tear' },
  angry:   { bg: '#ffe1d6', mouth: 'M32 72 Q50 62 68 72', brows: 'angry', extra: null },
  shy:     { bg: '#e8e2fa', mouth: 'M38 68 Q50 72 62 68', brows: null, extra: 'blush' },
  worried: { bg: '#dcf3e6', mouth: 'M34 70 Q42 64 50 70 Q58 76 66 70', brows: 'sad', extra: 'sweat' },
}

export default function EmotionFace({ emotion, size = 120 }) {
  const f = FACES[emotion]
  if (!f) return null
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${emotion} face`}>
      <circle cx="50" cy="50" r="46" fill={f.bg} stroke="#31405a" strokeWidth="3" />
      <circle cx="35" cy="42" r="5" fill="#31405a" />
      <circle cx="65" cy="42" r="5" fill="#31405a" />
      {f.brows === 'angry' && <><path d="M26 32 L44 38" stroke="#31405a" strokeWidth="4" strokeLinecap="round" /><path d="M74 32 L56 38" stroke="#31405a" strokeWidth="4" strokeLinecap="round" /></>}
      {f.brows === 'sad' && <><path d="M26 36 L44 30" stroke="#31405a" strokeWidth="4" strokeLinecap="round" /><path d="M74 36 L56 30" stroke="#31405a" strokeWidth="4" strokeLinecap="round" /></>}
      {f.extra === 'tear' && <path d="M35 50 q-4 10 0 12 q4 -2 0 -12z" fill="#4a90d9" />}
      {f.extra === 'blush' && <><circle cx="24" cy="56" r="6" fill="#f4a6b8" /><circle cx="76" cy="56" r="6" fill="#f4a6b8" /></>}
      {f.extra === 'sweat' && <path d="M80 22 q-6 10 0 13 q6 -3 0 -13z" fill="#4a90d9" />}
      <path d={f.mouth} stroke="#31405a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
