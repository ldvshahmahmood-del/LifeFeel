import EmotionFace from './EmotionFace'

// Renders a question's picture. kind: emoji | text | count | emotion
export default function Visual({ visual, size = 'lg' }) {
  if (!visual) return null
  const big = size === 'lg'
  if (visual.kind === 'emotion') return <EmotionFace emotion={visual.value} size={big ? 150 : 72} />
  if (visual.kind === 'text')
    return <span aria-hidden="true" className={`font-extrabold text-sky-700 ${big ? 'text-6xl sm:text-8xl' : 'text-4xl'}`}>{visual.value}</span>
  if (visual.kind === 'count')
    return (
      <span aria-label={`${visual.count} ${visual.value}`} role="img" className={`flex flex-wrap justify-center gap-2 ${big ? 'text-6xl' : 'text-3xl'}`}>
        {Array.from({ length: visual.count }, (_, i) => <span key={i} aria-hidden="true">{visual.value}</span>)}
      </span>
    )
  return <span aria-hidden="true" className={`max-w-full break-words text-center leading-none ${big ? 'text-6xl sm:text-8xl' : 'text-5xl'}`}>{visual.value}</span>
}
