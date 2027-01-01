import { rock, distance, X, Y, R } from './physics.js'
import { inHouse, guard, score } from './rules.js'
import { seeded } from './data-rinks.js'
// 90 seeded one-shot drills: 9 shot types x 10 ends, one at each end's
// opening gravity (1.00g down to 0.17g), boards reseeded per end.
const tasks = [
  ['Button Draw', 'draw', 'Stop within 42 of the button.', (s) => inHouse(s) && distance(s) <= 42],
  ['Post a Guard', 'guard', 'Park a guard in front of your red stone.', (s, b, t) => guard(s) && Math.abs(s.y - t.y) < 40],
  ['Clear the House', 'takeout', 'Remove the marked blue stone from play.', (s, b, t) => t.out],
  ['Soft Freeze', 'freeze', 'Stop within 6px of blue’s edge. Move it at most 14px.', (s, b, t, p) => !s.out && !t.out && distance(s, t) <= R * 2 + 6 && distance(t, p) <= 14],
  ['Hit and Stay', 'takeout', 'Remove blue and keep your shooter in the house.', (s, b, t) => t.out && inHouse(s)],
  ['Steal Two', 'draw', 'Finish with two red stones scoring.', (s, b) => score(b)[0] >= 2],
  ['Corner Guard', 'guard', 'Park a guard wide of the house, off the centre line.', (s) => guard(s) && Math.abs(s.y - Y) > 64],
  ['Raise the Guard', 'takeout', 'Promote your own guard into the house.', (s, b, t) => inHouse(t)],
  ['Double Clear', 'takeout', 'Remove both blue stones from play.', (s, b) => !b.some((r) => r.team === 1)],
]
function setup(k, i, y, random) {
  const target = [
    rock(1, X + 75, y), rock(0, X, y), rock(1, X - 22, y), rock(1, X + 42, y),
    rock(1, X, y), rock(1, X + 108, Y + 45), rock(0, X - 10, Y), rock(0, X - 168, y),
    rock(1, X - 30, y),
  ][k]
  const stones = [target]
  if (k === 5) stones.push(rock(0, X + 39, Y - 55))
  if (k === 8) stones.push(rock(1, X + 38, y))
  if (k !== 8 && i > 0) stones.push(rock(1, 786 + random() * 45, Y + (y > Y ? -1 : 1) * (99 - i * 7)))
  if (i === 9 && k !== 8) stones.push(rock(0, 1148, 285))
  return stones
}
export const drills = tasks.flatMap(([type, call, goal, pass], k) =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((end, i) => {
    const seed = 701 + k * 10 + i, random = seeded(seed)
    const y = Y + [0, 56, -68, 35, -45, 62, -30, 48, -58, 20][i] + Math.round(random() * 8)
    return { name: type + ' ' + end, type, seed, end, call, goal, stones: setup(k, i, y, random), pass }
  }),
)
