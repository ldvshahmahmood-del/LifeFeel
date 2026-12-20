const T = (id, label) => ({ id, label })
export default {
  id: 'literacy', category: 'literacy',
  activities: [
    {
      id: 'literacy-letters', type: 'choice', title: 'Find the Letter', level: 1,
      instructions: 'Listen. Tap the letter you hear.',
      questions: [
        { id: 'q1', prompt: 'Which one is the letter B?', visual: { kind: 'text', value: 'B' }, options: [T('a', 'A'), T('b', 'B'), T('c', 'C')], answer: 'b' },
        { id: 'q2', prompt: 'Which one is the letter M?', visual: { kind: 'text', value: 'M' }, options: [T('n', 'N'), T('m', 'M'), T('w', 'W')], answer: 'm' },
        { id: 'q3', prompt: 'Which one is the letter S?', visual: { kind: 'text', value: 'S' }, options: [T('s', 'S'), T('z', 'Z'), T('e', 'E')], answer: 's' },
        { id: 'q4', prompt: 'Which one is the letter T?', visual: { kind: 'text', value: 'T' }, options: [T('l', 'L'), T('i', 'I'), T('t', 'T')], answer: 't' },
      ],
    },
    {
      id: 'literacy-first-sound', type: 'choice', title: 'First Sound', level: 2,
      instructions: 'Look at the picture. Which letter does the word start with?',
      questions: [
        { id: 'q1', prompt: 'Apple starts with which letter?', visual: { kind: 'emoji', value: '🍎' }, options: [T('a', 'A'), T('p', 'P'), T('o', 'O')], answer: 'a' },
        { id: 'q2', prompt: 'Sun starts with which letter?', visual: { kind: 'emoji', value: '☀️' }, options: [T('n', 'N'), T('s', 'S'), T('u', 'U')], answer: 's' },
        { id: 'q3', prompt: 'Fish starts with which letter?', visual: { kind: 'emoji', value: '🐟' }, options: [T('f', 'F'), T('h', 'H'), T('i', 'I')], answer: 'f' },
      ],
    },
  ],
}
