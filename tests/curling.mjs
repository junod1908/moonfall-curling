import assert from 'node:assert/strict'
import { gravity, rinks, ice, seeded, ENDS } from '../game/src/data-rinks.js'
import { skips } from '../game/src/data-skips.js'
import { drills } from '../game/src/data-drills.js'
import {
  drawPreset, compareThrow,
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
  weightFor,
  solveWeight,
} from '../game/src/physics.js'
import { moveBrush, clearSweep, sweepControl } from '../game/src/input.js'
import { forecastLabel, score, match, turn, advance, settle, finish, inHouse } from '../game/src/rules.js'
import { plan } from '../game/src/ai-skip.js'

assert.deepEqual([gravity.length, skips.length, rinks.length, drills.length, ENDS], [20, 24, 12, 90, 10])
assert(gravity.every((g,i)=>i===0||g<gravity[i-1]), 'gravity strictly falls')
assert.equal(ice(1,0,1).g, 0.84, 'first half-end drop lands in end 1')
assert.equal(ice(10,0,1).g, 0.16)
assert.equal(new Set(drills.map((d) => d.type)).size, 9)
assert.equal(new Set(skips.map((s) => s.epithet)).size, 24)
assert.equal(new Set(rinks.map((r) => r.feature)).size, 12)
console.log('20 gravity states · 10 ends · 24 rival skips · 12 lunar venues · 288 matchups · 90 drills')
const sheet = ice(1)
const draw = { weight: weights.draw, angle: line(weights.draw, 1, sheet), spin: 1 }
const s = launch(0, draw, sheet),
  low = { ...s }
while (step([s], sheet)) {}
while (step([low], ice(10, 0, 1))) {}
assert(inHouse(s) && !speed(s) && low.out && low.x > 1200)
console.log(
  'Same launch speed · 1.00g rests at x=' + s.x.toFixed(1) + ' · 0.16g out at x=' + low.x.toFixed(1),
)
const errors = []
const matrix = rinks.map(({ name }, i) => {
  const [earth, moon] = compareThrow(ice(1, i), ice(10, i, 1))
  assert(inHouse(earth.shooter) && !speed(earth.shooter) && moon.shooter.out, name)
  const row = { venue: name }
  for (const [j, g] of gravity.entries()) {
    const surface = ice(Math.floor(j / 2) + 1, i, j % 2)
    row[g.toFixed(2)] = [-1, 1].map((spin) => {
      const { shooter } = simulate([], drawPreset(surface, spin), surface)
      const error = distance(shooter)
      assert(inHouse(shooter) && !speed(shooter) && error < 81, name + ' ' + g + 'g spin ' + spin)
      errors.push(error)
      return error.toFixed(1)
    }).join('/')
  }
  return row
})
console.log('UI Draw radial px, out-turn/in-turn')
console.table(matrix)
console.log('Draw mean/max', errors.reduce((a,b) => a+b, 0)/errors.length, Math.max(...errors))
assert.equal(errors.length, 480)
const fresh = match()
function labelAt(dx, dy) {
  const stop = rock(0, X + dx, Y + dy)
  return forecastLabel(fresh, { stop, stones: [stop] })
}
assert.equal(labelAt(6, 8), 'on the button')
assert.equal(labelAt(0, 100), '100px from button · below')
assert.equal(labelAt(-30, -40), '50px from button · short ↖')
assert.notEqual(labelAt(8, 8), 'on the button')
assert.equal(forecastLabel(fresh, forecast([], draw, ice(10, 0, 1))), 'OUT')
const hog = forecast([], { ...draw, weight: 40 }, sheet)
for (let i = 0; i < 2; i++) assert.match(forecastLabel(fresh, hog), /^SHORT/)
const protectedGuard = { ...rock(1, 767, Y), touched: true }
const preview = { ...match(), board: [protectedGuard], thrown: 4 }
const before = structuredClone(preview)
const hit = forecast(preview.board, { ...draw, weight: 1600 }, sheet)
assert.match(forecastLabel(preview, hit), /^RESTORED/)
assert.doesNotMatch(forecastLabel({ ...preview, thrown: 5 }, hit), /^RESTORED/)
assert.deepEqual(preview, before)
assert(!hog.stop.out)
assert(!simulate(preview.board, { ...draw, weight: 40 }, sheet).stones[0].touched)
console.log('Radial forecast, hog, out and free guard preview pass')

const input = {}, moving = rock(0, 400, Y)
clearSweep(input)
const control = () => sweepControl(input, moving, 0.5)
const move = (buttons, x, y) => moveBrush(input, { buttons, pointerId: 1 }, () => [x, y])
const noSweep = () => {
  assert.equal(control().strength, 0)
  assert.equal(control().bias, 0)
}
move(0, 448, Y)
noSweep()
input.press = { id: 1, point: [448, Y] }
assert.equal(control().strength, 1)
move(1, 480, Y)
assert(control().strength > 0 && control().strength < 1)
for (const point of [[399, Y], [900, Y], [448, Y + 40]]) {
  move(1, ...point)
  noSweep()
}
move(1, 448, Y - 24)
assert(control().bias < 0)
move(0, 448, Y)
move(0, 448, Y)
noSweep()
input.press = { id: 1, point: null }
move(1, 10, 700)
assert.deepEqual(control(), { strength: 0.72, bias: 0 })
clearSweep(input)
input.keys.add('a')
assert(control().bias < 0 && control().strength > 0)
input.keys.clear()
input.keys.add(' ')
input.keys.add('d')
assert(control().bias > 0)
input.keys.delete('d')
assert.equal(control().bias, 0)
input.hot = true
noSweep()
clearSweep(input)
input.hot = false
noSweep()
console.log('Hover, release, lane, button drift, steering and heat lock pass')

const swept = simulate([], { ...draw, brushSteps: 40, strength: 1 }, sheet).shooter
assert(swept.x > s.x && swept.y < s.y)
for (let i = 0; i < rinks.length; i++)
  for (let end = 1; end <= ENDS; end++) {
    const surface = ice(end, i)
    const shot = (weight) => ({ weight, angle: line(weight, 1, surface), spin: 1 })
    const target = rock(1, X, Y)
    assert(inHouse(simulate([], solveWeight(weights.draw, 1, surface), surface).shooter))
    assert(simulate([target], shot(weightFor(weights.takeout, surface)), surface).stones[0].out)
  }
console.log('Sweep carries farther and straightens · draws and takeouts pass on all 120 venue-end combinations')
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
m.end = 9
assert.equal(finish(m, [2, 0]), false)
advance(m)
assert.equal(finish(m, [0, 0]), false)
advance(m)
assert.equal(finish(m, [0, 1]), true)
console.log('Score 2–0 · five-rock rule, hog line, hammer, blank and extra end pass')
const game = match(),
  random = seeded(205)
let shots = 0
for (let end = 1; end <= ENDS; end++) {
  while (game.thrown < 16) {
    const surface = ice(end, 0, game.thrown >= 8 ? 1 : 0) // half-end drop per throw
    const team = turn(game),
      before = game.board
    const shot = team
      ? plan(game, surface, skips[shots % 24], random).shot
      : { weight: weightFor(921, surface), spin: 1, angle: line(weightFor(921, surface), 1, surface) }
    const result = simulate(before, shot, surface, team)
    game.board = result.stones
    settle(game, before, result.shooter)
    assert(game.board.every((r) => !speed(r) && Number.isFinite(distance(r))))
    shots++
  }
  finish(game)
  advance(game)
}
assert.equal(shots, 160)
console.log('160 deliveries simulated · final score ' + game.total.join('–'))

import { freezeShot } from '../game/src/physics.js'
for (const drill of drills) {
  const surface = ice(drill.end),
    t = drill.stones[0]
  let solved = false
  outer: for (const spin of [-1, 1])
    for (const weight of [560, 640, 700, 760, 830, 900, 970, 1050, 1130, 1220, 1330, 1480].map((w) => weightFor(w, surface))) {
      const base = line(weight, spin, surface, t.x, t.y)
      for (const off of [-0.09, -0.06, -0.035, -0.015, 0, 0.015, 0.035, 0.06, 0.09]) {
        const shot = drill.call === 'freeze' && weight === weightFor(900, surface)
          ? freezeShot(t, spin, surface)
          : { weight, spin, angle: base + off }
        const { stones, shooter } = simulate(drill.stones, shot, surface)
        const test = { board: stones, thrown: 6 }
        settle(test, drill.stones, shooter)
        if (drill.pass(shooter, test.board, stones[0], t)) { solved = true; break outer }
      }
    }
  assert(solved, drill.name)
}
console.log('All 90 drills have a passing shot')

// Sweep steering and gravity feel, measured not asserted by eye.
import { forecast } from '../game/src/physics.js'
const lowIce = ice(10, 0, 1)
const lowShot = solveWeight(921, 1, lowIce)
const earthShot = { weight: 921, spin: 1, angle: line(921, 1, sheet) }
const lowF = forecast([], lowShot, lowIce), earthF = forecast([], earthShot, sheet)
assert(lowF.hang > earthF.hang * 1.8 && Math.abs(lowF.drift) > Math.abs(earthF.drift) * 3)
const steerL = forecast([], { ...lowShot, brushSteps: 200, strength: 0.9, bias: -0.8 }, lowIce)
const steerR = forecast([], { ...lowShot, brushSteps: 200, strength: 0.9, bias: 0.8 }, lowIce)
assert(steerR.stop.y > steerL.stop.y + 25, 'brush side steers the line')
console.log('0.16g hang ' + lowF.hang.toFixed(1) + 's vs 1.00g ' + earthF.hang.toFixed(1) +
  's · bend ' + Math.abs(lowF.drift) + 'px vs ' + Math.abs(earthF.drift) + 'px · brush-side steer Δy=' +
  Math.round(steerR.stop.y - steerL.stop.y) + 'px')
const intentPlan = plan(match(), sheet, skips[23], seeded(7))
assert(intentPlan.intent && intentPlan.quote === skips[23].quote)
for (const [i, skip] of skips.entries()) {
  for (const end of [1, 10]) {
    const surface = ice(end, skip.home)
    const state = { ...match(), end, thrown: 1, board: [rock(0, X, Y)] }
    const { shot } = plan(state, surface, skip, seeded(400 + i))
    assert(Number.isFinite(shot.angle) && shot.weight > 0)
    const { stones } = simulate(state.board, shot, surface, 1)
    assert(stones.every(r => Number.isFinite(distance(r)) && (r.out || !speed(r))))
  }
}
console.log('All 24 home rivals settle at both gravity extremes')
console.log('AI declares intent: ' + intentPlan.intent)

// Gravity is felt on the slider: same weight flies out at 0.16g, scaled weight draws.
assert(weightFor(921, ice(10, 0, 1)) < 160 && weightFor(921, ice(1)) === 921)
assert(simulate([], { weight: 921, spin: 1, angle: 0 }, ice(10, 0, 1)).shooter.out)
console.log('Launch-weight gravity: button draw 921 Earth px at 1.00g -> ' + weightFor(921, ice(10, 0, 1)) + ' at 0.16g')

// repair4 invariants: monotonic ladder, stats partition, sweep registration model
assert(skips.every((k, i) => i === 0 || k.accuracy > skips[i - 1].accuracy), 'ladder accuracy strictly rises')
{
  const m2 = match(), rnd = seeded(99)
  for (let end = 1; end <= ENDS; end++) {
    while (m2.thrown < 16) {
      const surface = ice(end, 3, m2.thrown >= 8 ? 1 : 0)
      const team = turn(m2), before = m2.board
      const shot = plan(m2, surface, team ? skips[0] : skips[7], rnd).shot
      const r = simulate(before, shot, surface, team)
      m2.board = r.stones
      settle(m2, before, r.shooter)
      m2.stats.shots[team]++
    }
    finish(m2); advance(m2)
  }
  for (const t of [0, 1]) {
    assert.equal(m2.stats.shots[t], 80)
    assert(m2.stats.house[t] + m2.stats.outs[t] <= 80,
      `stats partition team ${t}: house ${m2.stats.house[t]} + outs ${m2.stats.outs[t]} <= 80`)
  }
  console.log('ladder monotonic · stats partition house+outs<=80 both teams · final ' + m2.total.join('–'))
}
