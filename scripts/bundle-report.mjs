// Usage: npm run build && node scripts/bundle-report.mjs   -> docs/evidence/bundle.json
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const dir = join(process.cwd(), 'dist', 'assets')
const files = readdirSync(dir).filter((f) => /\.(js|css)$/.test(f)).map((f) => {
  const buf = readFileSync(join(dir, f))
  return { file: f.replace(/-[\w-]{6,}(\.\w+)$/, '$1'), rawKB: +(statSync(join(dir, f)).size / 1024).toFixed(1), gzipKB: +(gzipSync(buf).length / 1024).toFixed(1) }
}).sort((a, b) => b.gzipKB - a.gzipKB)
const total = (k) => +files.reduce((s, f) => s + f[k], 0).toFixed(1)
writeFileSync('docs/evidence/bundle.json', JSON.stringify({
  measuredAt: new Date().toISOString(),
  note: 'Entry bundle (index-*.js + index-*.css) is what every first visit downloads; page chunks load on demand.',
  entryGzipKB: +files.filter((f) => /^index\./.test(f.file)).reduce((s, f) => s + f.gzipKB, 0).toFixed(1),
  allAssetsGzipKB: total('gzipKB'), files,
}, null, 2))
console.log(readFileSync('docs/evidence/bundle.json', 'utf8').split('\n').slice(0, 12).join('\n'))
