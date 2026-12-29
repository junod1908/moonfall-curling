import assert from 'node:assert/strict'
import { gravity, rinks, ice, seeded } from '../game/src/data-rinks.js'
import { skips } from '../game/src/data-skips.js'
import { drills } from '../game/src/data-drills.js'
import {
  rock,
  line,
  simulate,
  weights,
  X,
  Y,
  speed,
  launch,
  step,
  distance,
} from '../game/src/physics.js'
import { score, match, turn, advance, settle, finish, inHouse } from '../game/src/rules.js'
import { plan } from '../game/src/ai-skip.js'

assert.deepEqual([gravity.length, skips.length, rinks.length, drills.length], [8, 12, 6, 24])
assert.equal(new Set(drills.map((d) => d.type)).size, 6)
console.log('8 gravity steps · 12 skips · 6 rinks · 24 drills')
const sheet = ice(1)
const draw = { weight: weights.draw, angle: line(weights.draw, 1, sheet), spin: 1 }
const s = launch(0, draw, sheet),
  low = { ...s }
while (step([s], sheet)) {}
while (step([low], ice(8))) {}
assert(inHouse(s) && !speed(s) && low.out && low.x > 1200)
console.log(
  'Same launch speed · 1.00g rests at x=' + s.x.toFixed(1) + ' · 0.16g out at x=' + low.x.toFixed(1),
)
const swept = simulate([], { ...draw, brushSteps: 40, strength: 1 }, sheet).shooter
assert(swept.x > s.x && swept.y < s.y)
for (let i = 0; i < 6; i++)
  for (let end = 1; end <= 8; end++) {
    const surface = ice(end, i)
    const shot = (weight) => ({ weight, angle: line(weight, 1, surface), spin: 1 })
    const target = rock(1, X, Y)
    assert(inHouse(simulate([], shot(weights.draw), surface).shooter))
    assert(simulate([target], shot(weights.takeout), surface).stones[0].out)
  }
console.log('Sweep carries farther and straightens · draws and takeouts pass on all 48 ice combinations')
const position = [rock(0, X, Y), rock(0, X - 43, Y), rock(1, X + 60, Y), rock(0, X, Y + 101)]
assert.deepEqual(score(position), [2, 0])
const m = match()
assert.equal(turn(m), 0)
m.thrown = 4
const guard = rock(1, 767, Y),
  shooter = rock(0, 778, Y)
m.board = [{ ...guard, out: true }, shooter]
assert.match(settle(m, [guard], shooter), /Free guard/)
assert.deepEqual(m.board, [guard])
m.board = [{ ...guard, out: true }, shooter]
settle(m, [guard], shooter)
assert.deepEqual(m.board, [shooter])
const short = rock(0, 690, Y)
m.board = [short]
assert.match(settle(m, [], short), /Hog/)
finish(m, [0, 2])
assert.equal(m.hammer, 0)
advance(m)
finish(m, [0, 0])
assert.equal(m.hammer, 0)
m.end = 8
assert.equal(finish(m, [2, 0]), false)
advance(m)
assert.equal(finish(m, [0, 1]), true)
console.log('Score 2–0 · five-rock rule, hog line, hammer, blank and extra end pass')
const game = match(),
  random = seeded(205)
let shots = 0
for (let end = 1; end <= 8; end++) {
  const surface = ice(end)
  while (game.thrown < 16) {
    const team = turn(game),
      before = game.board
    const shot = team
      ? plan(game, surface, skips[shots % 12], random).shot
      : { weight: 921, spin: 1, angle: line(921, 1, surface) }
    const result = simulate(before, shot, surface, team)
    game.board = result.stones
    settle(game, before, result.shooter)
    assert(game.board.every((r) => !speed(r) && Number.isFinite(distance(r))))
    shots++
  }
  finish(game)
  advance(game)
}
assert.equal(shots, 128)
console.log('128 deliveries simulated · final score ' + game.total.join('–'))

import { freezeShot } from '../game/src/physics.js'
for (const drill of drills) {
  const surface = ice(drill.end),
    t = drill.stones[0]
  let solved = false
  for (const spin of [-1, 1]) {
    const weight = weights[drill.call],
      targeted = ['guard', 'takeout'].includes(drill.call)
    const angle = () => line(weight, spin, surface, targeted ? t.x : X, targeted ? t.y : Y)
    const shot =
      drill.call === 'freeze' ? freezeShot(t, spin, surface) : { weight, spin, angle: angle() }
    const { stones, shooter } = simulate(drill.stones, shot, surface)
    const test = { board: stones, thrown: 6 }
    settle(test, drill.stones, shooter)
    if (drill.pass(shooter, test.board, stones[0], t)) {
      solved = true
      break
    }
  }
  assert(solved, drill.name)
}
console.log('All 24 drills have a passing shot')
