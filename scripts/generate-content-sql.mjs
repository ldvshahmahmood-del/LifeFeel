// Usage: node scripts/generate-content-sql.mjs
import { readdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { buildContentSql } from './contentSql.js'

const dir = join(process.cwd(), 'src', 'modules')
const mods = []
for (const name of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  mods.push((await import(pathToFileURL(join(dir, name, 'manifest.js')).href)).default)
}
writeFileSync(join(process.cwd(), 'supabase', 'migrations', '0004_content.sql'), buildContentSql(mods))
console.log(`Wrote 0004_content.sql for ${mods.length} modules`)
