import { X, Y, HACK, weights, weightFor, distance, line, simulate } from './physics.js'
import { score, guard, settle } from './rules.js'
export const calls = {
  draw: 'Finding the button',
  guard: 'Protecting the line',
  takeout: 'Removing shot rock',
  freeze: 'Nestling against stone',
}
export function plan(m, ice, skip, random) {
  const rival = m.board
    .filter((s) => !s.team && !(m.thrown < 5 && guard(s)))
    .sort((a, b) => distance(a) - distance(b))[0]
  const ahead = score(m.board)[1] > 0
  const choices = {
    draw: 1,
    guard: m.thrown >= 14 ? 0 : ahead ? 2 : m.thrown < 4 ? 0.8 : 0.15,
    takeout: rival ? skip.aggression * (ahead ? 1 : 4) : 0,
    freeze: rival ? 0.95 - skip.aggression * 0.6 : 0,
  }
  choices[skip.preferred] *= 2.3
  let roll = random() * Object.values(choices).reduce((a, b) => a + b)
  const call = Object.keys(choices).find((k) => (roll -= choices[k]) <= 0) || 'draw'
  const x = call === 'guard' ? 788 : call === 'draw' ? X : rival.x - (call === 'freeze' ? 38 : 0)
  const y = call === 'guard' ? Y + (random() - 0.5) * 140 : call === 'draw' ? Y : rival.y
  const weight = weightFor(call === 'takeout' ? weights.takeout : Math.hypot(x - HACK, y - Y), ice)
  const brushSteps = Math.min(140, Math.round((56 * skip.sweep * (0.45 + 0.55 * skip.accuracy)) / Math.sqrt(Math.max(ice.g, 0.52)))) // R3 low-g cap: sweep time near player, skill still scales
  let best = -Infinity,
    shot
  for (const spin of [-1, 1])
    for (const delta of [-35, 0, 31].map((d) => d * ice.g)) {
      const w = weight * (1 - 0.085 * skip.sweep ** 2) + delta
      const aim = line(w, spin, ice, x, y, brushSteps, skip.sweep)
      for (const offset of [-0.075, -0.033, -0.011, 0, 0.011, 0.033, 0.075]) {
        const candidate = { angle: aim + offset, weight: w, spin, brushSteps, strength: skip.sweep }
        const { stones, shooter } = simulate(m.board, candidate, ice, 1)
        const test = { ...m, board: stones, simulated: true }
        if (settle(test, m.board, shooter).startsWith('Free')) continue
        const [them, us] = score(test.board)
        // Weak rivals misread the sheet: candidate values carry noise scaled
        // by inaccuracy, so the search itself picks suboptimal lines (the
        // old perfect search made the 45% rival play like a solver).
        let value = (us - them) * 88 - (shooter.out ? 230 : distance(shooter, { x, y })) * 0.5
        value += (random() - 0.5) * 380 * (1 - skip.accuracy) ** 1.5
        if (call === 'takeout' && stones[m.board.indexOf(rival)].out) value += 140
        if (call === 'guard' && guard(shooter)) value += 132
        if (call === 'freeze') value -= distance(stones[m.board.indexOf(rival)], rival)
        if (value > best) {
          best = value
          shot = candidate
        }
      }
    }
  shot ??= { weight, spin: 1, angle: 0 }
  // Declared intent: what this rival is trying to do to the end, and why.
  const mine = score(m.board)[1], theirs = score(m.board)[0]
  const lastStone = m.thrown >= 14, hammerStone = m.hammer === 1 && m.thrown === 15
  const why = hammerStone
    ? 'hammer in hand — this one decides the end'
    : lastStone
      ? 'no stones left to fix a mistake'
      : mine > 0
        ? 'protecting shot rock and the lead'
        : theirs > 0
          ? 'chasing your shot rock before it settles'
          : m.thrown < 4
            ? 'setting the shape of the end early'
            : 'building pressure for the hammer'
  const aimText = {
    draw: 'DRAW to the button',
    guard: 'GUARD the line',
    takeout: 'TAKEOUT your shot rock',
    freeze: 'FREEZE onto your stone',
  }[call]
  const intent = aimText + ' — ' + why + '.'
  const quote = skip.quote
  // Low gravity punishes the rival too: delivery error grows as g falls,
  // most for weak skips, instead of the AI staying solver-precise at 0.16g.
  const error = (1 - skip.accuracy) * (ice.name === skip.homeRink ? 0.85 : 1) * (1 + (1 - ice.g) * 0.3 * (1 - skip.accuracy)) // low-g punishes, not decides
  shot.angle += (random() - 0.5) * 0.20 * error
  shot.weight += (random() - 0.5) * 220 * error * ice.g
  return { call, shot, intent, quote }
}
