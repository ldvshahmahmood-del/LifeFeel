// ACTIVITY TYPE REGISTRY (QA2). Any file in ./types/ exporting `type` and a default React
// component becomes a playable activity type automatically.
const found = import.meta.glob(['./types/*.jsx', '!./types/*.test.jsx'], { eager: true })

export const activityTypes = Object.fromEntries(Object.values(found).map((m) => [m.type, m.default]))
