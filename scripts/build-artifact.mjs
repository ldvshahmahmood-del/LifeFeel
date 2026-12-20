// Builds the sandboxed demo variant into dist-artifact/ (cross-platform way to set the env flag).
import { spawnSync } from 'node:child_process'
const r = spawnSync('npx', ['vite', 'build'], { stdio: 'inherit', shell: true, env: { ...process.env, VITE_ARTIFACT_BUILD: '1' } })
process.exit(r.status ?? 1)
