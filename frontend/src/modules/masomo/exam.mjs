export const questions = [
  { text: 'What is 36 + 27?', options: ['53', '63', '73', '62'], answer: 1, why: 'Add the ones: 6 + 7 = 13. Carry 1 to the tens: 3 + 2 + 1 = 6.' },
  { text: 'Which fraction is equal to one half?', options: ['2/4', '1/3', '3/4', '2/3'], answer: 0, why: 'Two out of four equal parts is the same amount as one out of two.' },
  { text: 'A rectangle is 8 cm long and 3 cm wide. What is its area?', options: ['11 cm²', '22 cm²', '24 cm²', '16 cm²'], answer: 2, why: 'Area = length × width. 8 × 3 = 24 cm².' },
  { text: 'What is 7 × 8?', options: ['48', '54', '64', '56'], answer: 3, why: 'Seven groups of eight make 56.' },
  { text: 'A pencil costs KSh 15. What do 4 pencils cost?', options: ['KSh 45', 'KSh 60', 'KSh 75', 'KSh 19'], answer: 1, why: '15 × 4 = 60 shillings.' },
  { text: 'How many minutes are in 2 hours?', options: ['60', '100', '120', '200'], answer: 2, why: 'Each hour has 60 minutes. 2 × 60 = 120.' },
  { text: 'Which number is divisible by 5?', options: ['42', '65', '73', '81'], answer: 1, why: 'Whole numbers ending in 0 or 5 are divisible by 5.' },
  { text: 'What is 100 − 46?', options: ['54', '64', '56', '44'], answer: 0, why: '100 minus 40 is 60; subtract another 6 to get 54.' },
  { text: 'What is the next number: 3, 6, 9, 12, …?', options: ['13', '14', '18', '15'], answer: 3, why: 'Add 3 each time. 12 + 3 = 15.' },
  { text: 'A triangle has how many sides?', options: ['2', '4', '3', '5'], answer: 2, why: 'A triangle is a shape with three straight sides.' },
]
export function markAnswers(items, answers) {
  const correct = items.filter((q, i) => answers[i] === q.answer).length
  return { correct, total: items.length, percent: items.length ? Math.round(correct / items.length * 100) : 0 }
}
