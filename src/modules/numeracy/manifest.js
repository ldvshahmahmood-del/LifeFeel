const N = (n) => ({ id: String(n), label: String(n) })
export default {
  id: 'numeracy', category: 'numeracy',
  activities: [
    {
      id: 'numeracy-count', type: 'choice', title: 'Count the Apples', level: 1,
      instructions: 'Count the apples. Tap the right number.',
      questions: [
        { id: 'q1', prompt: 'How many apples can you see?', visual: { kind: 'count', value: '🍎', count: 5 }, options: [N(3), N(5), N(4)], answer: '5' },
        { id: 'q2', prompt: 'How many apples can you see?', visual: { kind: 'count', value: '🍎', count: 2 }, options: [N(2), N(1), N(3)], answer: '2' },
        { id: 'q3', prompt: 'How many apples can you see?', visual: { kind: 'count', value: '🍎', count: 4 }, options: [N(5), N(3), N(4)], answer: '4' },
        { id: 'q4', prompt: 'How many apples can you see?', visual: { kind: 'count', value: '🍎', count: 1 }, options: [N(1), N(2), N(3)], answer: '1' },
      ],
    },
    {
      id: 'numeracy-more', type: 'choice', title: 'Which Has More?', level: 2,
      instructions: 'Look at the two groups. Tap the group with more.',
      questions: [
        { id: 'q1', prompt: 'Which group has more stars?', visual: { kind: 'emoji', value: '⭐⭐⭐  or  ⭐' }, options: [{ id: 'a', label: '3 stars' }, { id: 'b', label: '1 star' }], answer: 'a' },
        { id: 'q2', prompt: 'Which group has more balls?', visual: { kind: 'emoji', value: '⚽  or  ⚽⚽⚽⚽' }, options: [{ id: 'a', label: '1 ball' }, { id: 'b', label: '4 balls' }], answer: 'b' },
      ],
    },
  ],
}
