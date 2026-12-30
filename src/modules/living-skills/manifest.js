const T = (id, label, v) => ({ id, label, visual: v && { kind: 'emoji', value: v } })
export default {
  id: 'living-skills', category: 'living-skills',
  activities: [
    {
      id: 'living-wash', type: 'choice', title: 'Clean and Healthy', level: 1,
      instructions: 'Tap what helps us stay clean.',
      questions: [
        { id: 'q1', prompt: 'What do we use to wash our hands?', visual: { kind: 'emoji', value: '🙌' }, options: [T('soap', 'Soap and water', '🧼'), T('toy', 'A toy', '🧸'), T('book', 'A book', '📘')], answer: 'soap' },
        { id: 'q2', prompt: 'What do we use to clean our teeth?', visual: { kind: 'emoji', value: '😁' }, options: [T('brush', 'Toothbrush', '🪥'), T('spoon', 'Spoon', '🥄'), T('shoe', 'Shoe', '👟')], answer: 'brush' },
        { id: 'q3', prompt: 'It is raining. What do we take outside?', visual: { kind: 'emoji', value: '🌧️' }, options: [T('umbrella', 'Umbrella', '☂️'), T('sunglasses', 'Sunglasses', '🕶️'), T('ball', 'Ball', '⚽')], answer: 'umbrella' },
      ],
    },
  ],
}
