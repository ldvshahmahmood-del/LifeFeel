// MODULE REGISTRY (QA2 / ADR-02).
// Every folder in src/modules/<name>/ with a manifest.js is discovered automatically.
// Adding a new learning module = adding a folder. No existing file is edited.
const found = import.meta.glob('./*/manifest.js', { eager: true })

export const CATEGORIES = [
  { id: 'social', title: 'Feelings & Friends', icon: '💛', tint: 'bg-butter-100' },
  { id: 'literacy', title: 'Letters & Words', icon: '🔤', tint: 'bg-sky-100' },
  { id: 'numeracy', title: 'Numbers', icon: '🔢', tint: 'bg-mint-100' },
  { id: 'cognitive', title: 'Think & Spot', icon: '🧩', tint: 'bg-lilac-100' },
  { id: 'communication', title: 'Say It', icon: '💬', tint: 'bg-coral-100' },
  { id: 'living-skills', title: 'Daily Life', icon: '🏠', tint: 'bg-mint-100' },
]

export const modules = Object.values(found).map((m) => m.default)

export const activities = modules.flatMap((m) =>
  m.activities.map((a) => ({ ...a, category: m.category, moduleId: m.id })),
)

export const getActivity = (id) => activities.find((a) => a.id === id) ?? null
export const activitiesIn = (category) => activities.filter((a) => a.category === category)
export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) ?? null
