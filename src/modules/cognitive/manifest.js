const T = (id, label, v) => ({ id, label, visual: v && { kind: 'emoji', value: v } })
export default {
  id: 'cognitive', category: 'cognitive',
  activities: [
    {
      id: 'cognitive-shapes', type: 'choice', title: 'Spot the Shape', level: 1,
      instructions: 'Find the shape that matches the name.',
      questions: [
        { id: 'q1', prompt: 'Which one is a circle?', visual: { kind: 'emoji', value: '🔵' }, options: [T('circle', 'Circle', '🔵'), T('square', 'Square', '🟥'), T('triangle', 'Triangle', '🔺')], answer: 'circle' },
        { id: 'q2', prompt: 'Which one is a square?', visual: { kind: 'emoji', value: '🟥' }, options: [T('circle', 'Circle', '🔵'), T('square', 'Square', '🟥'), T('triangle', 'Triangle', '🔺')], answer: 'square' },
        { id: 'q3', prompt: 'Which one is a triangle?', visual: { kind: 'emoji', value: '🔺' }, options: [T('square', 'Square', '🟥'), T('triangle', 'Triangle', '🔺'), T('circle', 'Circle', '🔵')], answer: 'triangle' },
      ],
    },
    {
      id: 'cognitive-odd', type: 'choice', title: 'Odd One Out', level: 2,
      instructions: 'One of these is different. Tap it.',
      questions: [
        { id: 'q1', prompt: 'Which one is different?', visual: { kind: 'emoji', value: '🍎 🍎 🚗 🍎' }, options: [T('apple', 'Apple', '🍎'), T('car', 'Car', '🚗')], answer: 'car' },
        { id: 'q2', prompt: 'Which one is different?', visual: { kind: 'emoji', value: '🐶 🐱 🐶 🐶' }, options: [T('dog', 'Dog', '🐶'), T('cat', 'Cat', '🐱')], answer: 'cat' },
      ],
    },
  ],
}
