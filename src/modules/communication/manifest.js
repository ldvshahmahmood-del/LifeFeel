const T = (id, label) => ({ id, label })
export default {
  id: 'communication', category: 'communication',
  activities: [
    {
      id: 'communication-say', type: 'choice', title: 'What Do I Say?', level: 1,
      instructions: 'Think about the picture. Tap the kind words to say.',
      questions: [
        { id: 'q1', prompt: 'You meet your teacher in the morning. What do you say?', visual: { kind: 'emoji', value: '👩‍🏫' }, options: [T('hello', 'Good morning!'), T('run', 'Run away'), T('shout', 'Shout')], answer: 'hello' },
        { id: 'q2', prompt: 'A friend gives you a pencil. What do you say?', visual: { kind: 'emoji', value: '✏️' }, options: [T('thanks', 'Thank you'), T('mine', 'It is mine'), T('nothing', 'Say nothing')], answer: 'thanks' },
        { id: 'q3', prompt: 'You want some water. What do you say?', visual: { kind: 'emoji', value: '💧' }, options: [T('please', 'Water, please'), T('grab', 'Grab it'), T('cry', 'Cry')], answer: 'please' },
      ],
    },
  ],
}
