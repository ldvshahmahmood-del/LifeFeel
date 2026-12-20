// FLAGSHIP MODULE - LifeFeel (Assignment 1): Learn Stories, Match Emotions, Select Emotion.
// Five emotions only: happy, sad, angry, shy, worried.
const E = (id, label) => ({ id, label, visual: { kind: 'emotion', value: id } })
const ALL = [E('happy', 'Happy'), E('sad', 'Sad'), E('angry', 'Angry'), E('shy', 'Shy'), E('worried', 'Worried')]
const T = (id, label) => ({ id, label })

export default {
  id: 'emotions',
  category: 'social',
  activities: [
    {
      id: 'emotions-story-balloon', type: 'story', title: "Mia's Red Balloon", level: 1,
      instructions: 'Listen to the story. Tap Next to turn the page.',
      pages: [
        { text: 'Mia has a bright red balloon. She holds it tight.', visual: { kind: 'emoji', value: '🎈' } },
        { text: 'Oh no! The wind pulls the balloon away. It floats up to the sky.', visual: { kind: 'emoji', value: '💨' } },
        { text: 'Mia watches it go. Her eyes fill with tears. Mia feels sad.', visual: { kind: 'emotion', value: 'sad' } },
        { text: 'Her friend gives her a hug. Mia feels a little better.', visual: { kind: 'emoji', value: '🤗' } },
      ],
    },
    {
      id: 'emotions-story-test', type: 'story', title: "Omar's Big Day", level: 1,
      instructions: 'Listen to the story. Tap Next to turn the page.',
      pages: [
        { text: 'Tomorrow Omar will read in front of his class.', visual: { kind: 'emoji', value: '📖' } },
        { text: 'His tummy feels funny. He keeps thinking, what if I make a mistake? Omar feels worried.', visual: { kind: 'emotion', value: 'worried' } },
        { text: 'Omar practises with his dad. He reads and reads.', visual: { kind: 'emoji', value: '👨‍👦' } },
        { text: 'The next day he reads well. Omar feels happy!', visual: { kind: 'emotion', value: 'happy' } },
      ],
    },
    {
      id: 'emotions-faces', type: 'choice', title: 'Name the Face', level: 1,
      instructions: 'Look at the face. Tap the word that matches.',
      questions: [
        { id: 'q1', prompt: 'How does this face feel?', visual: { kind: 'emotion', value: 'happy' }, options: [T('happy', 'Happy'), T('sad', 'Sad'), T('angry', 'Angry')], answer: 'happy' },
        { id: 'q2', prompt: 'How does this face feel?', visual: { kind: 'emotion', value: 'sad' }, options: [T('happy', 'Happy'), T('sad', 'Sad'), T('shy', 'Shy')], answer: 'sad' },
        { id: 'q3', prompt: 'How does this face feel?', visual: { kind: 'emotion', value: 'angry' }, options: [T('angry', 'Angry'), T('worried', 'Worried'), T('happy', 'Happy')], answer: 'angry' },
        { id: 'q4', prompt: 'How does this face feel?', visual: { kind: 'emotion', value: 'worried' }, options: [T('shy', 'Shy'), T('worried', 'Worried'), T('sad', 'Sad')], answer: 'worried' },
      ],
    },
    {
      id: 'emotions-situations', type: 'choice', title: 'Match the Feeling', level: 2,
      instructions: 'Read or listen to what happens. Tap the face that shows the feeling.',
      questions: [
        { id: 'q1', prompt: 'Mia gets a birthday present from her friends. How does Mia feel?', visual: { kind: 'emoji', value: '🎁' }, options: ALL, answer: 'happy' },
        { id: 'q2', prompt: "Ben's ice cream falls on the ground. How does Ben feel?", visual: { kind: 'emoji', value: '🍦' }, options: ALL, answer: 'sad' },
        { id: 'q3', prompt: "Someone breaks Sam's favourite toy on purpose. How does Sam feel?", visual: { kind: 'emoji', value: '🧸' }, options: ALL, answer: 'angry' },
        { id: 'q4', prompt: 'Lina meets many new children for the first time. How does Lina feel?', visual: { kind: 'emoji', value: '👋' }, options: ALL, answer: 'shy' },
        { id: 'q5', prompt: 'Nina hears loud thunder and cannot find her mum. How does Nina feel?', visual: { kind: 'emoji', value: '⛈️' }, options: ALL, answer: 'worried' },
      ],
    },
  ],
}
