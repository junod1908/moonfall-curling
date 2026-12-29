import { rock, distance, X, Y, R } from './physics.js'
import { inHouse, guard, score } from './rules.js'
import { seeded } from './data-rinks.js'
const tasks = [
  ['Button Draw', 'draw', 'Stop within 42 of the button.', (s) => inHouse(s) && distance(s) <= 42],
  [
    'Post a Guard',
    'guard',
    'Park a guard in front of your red stone.',
    (s, b, t) => guard(s) && Math.abs(s.y - t.y) < 40,
  ],
  ['Clear the House', 'takeout', 'Remove the marked blue stone from play.', (s, b, t) => t.out],
  [
    'Soft Freeze',
    'freeze',
    'Stop touching blue. Move it at most 14.',
    (s, b, t, p) => !s.out && !t.out && distance(s, t) <= R * 2 + 6 && distance(t, p) <= 14,
  ],
  [
    'Hit and Stay',
    'takeout',
    'Remove blue and keep your shooter in the house.',
    (s, b, t) => t.out && inHouse(s),
  ],
  ['Steal Two', 'draw', 'Finish with two red stones scoring.', (s, b) => score(b)[0] >= 2],
]
export const drills = tasks.flatMap(([type, call, goal, pass], k) =>
  [1, 4, 6, 8].map((end, i) => {
    const seed = 701 + k * 4 + i,
      random = seeded(seed)
    const y = Y + [0, 56, -68, 35][i] + Math.round(random() * 8)
    const target = [
      rock(1, X + 75, y),
      rock(0, X, y),
      rock(1, X - 22, y),
      rock(1, X + 42, y),
      rock(1, X, y),
      rock(1, X + 108, Y + 45),
    ][k]
    const stones = [target]
    if (k === 5) stones.push(rock(0, X + 39, Y - 55))
    if (i > 0) stones.push(rock(1, 786 + random() * 45, Y + (y > Y ? -1 : 1) * (99 - i * 14)))
    if (i === 3) stones.push(rock(0, 1148, 285))
    return { name: type + ' ' + (i + 1), type, seed, end, call, goal, stones, pass }
  }),
)
