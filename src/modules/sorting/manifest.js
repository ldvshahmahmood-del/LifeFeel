// QA2 DEMONSTRATION: this whole module (plus the `sort` activity type and one additive SQL migration)
// was added WITHOUT editing any existing source file. See QUALITY_ATTRIBUTES.md, QA2.
const bins = [{ id: 'land', label: 'Land', visual: { kind: 'emoji', value: '🌳' } }, { id: 'water', label: 'Water', visual: { kind: 'emoji', value: '🌊' } }]
const item = (id, emoji, name, answer) => ({ id, prompt: `Where does the ${name} live?`, visual: { kind: 'emoji', value: emoji }, options: bins, answer })

export default {
  id: 'sorting',
  category: 'cognitive',
  activities: [
    {
      id: 'cognitive-sort-habitat', type: 'sort', title: 'Land or Water?', level: 2,
      instructions: 'Look at the animal. Tap the place where it lives.',
      questions: [
        item('q1', '🐄', 'cow', 'land'),
        item('q2', '🐟', 'fish', 'water'),
        item('q3', '🐘', 'elephant', 'land'),
        item('q4', '🐙', 'octopus', 'water'),
        item('q5', '🐬', 'dolphin', 'water'),
      ],
    },
  ],
}
