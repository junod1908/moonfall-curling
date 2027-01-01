import { distance, HOUSE, HOG, X, Y, R } from './physics.js'
import { ENDS } from './data-rinks.js'
export const inHouse = (s) => !s.out && distance(s) <= HOUSE + R
export const guard = (s) => !s.out && s.x - R > HOG && s.x < X && !inHouse(s)
export const turn = (m) => (m.thrown % 2 ? m.hammer : 1 - m.hammer)
export const blankStats = () => ({ shots: [0, 0], house: [0, 0], hits: [0, 0], outs: [0, 0], sweep: [0, 0] })
export const match = () => ({
  end: 1, hammer: 1, thrown: 0, board: [], scores: [], hammers: [], total: [0, 0], stats: blankStats(),
})
// Record one delivered stone for the per-end table and match statistics.
export function recordShot(m, shooter) {
  const t = shooter.team, st = m.stats
  st.shots[t]++
  if (shooter.touched) st.hits[t]++
  // house/outs are tallied in settle/finish from final positions, not at rest
}
export function score(board) {
  const sorted = board.filter(inHouse).sort((a, b) => distance(a) - distance(b))
  const points = [0, 0]
  if (sorted.length) {
    const team = sorted[0].team
    const rival = sorted.find((s) => s.team !== team)
    points[team] = sorted.filter(
      (s) => s.team === team && (!rival || distance(s) < distance(rival)),
    ).length
  }
  return points
}
export function settle(m, before, shooter) {
  let message = ''
  if (m.thrown < 5 && before.some((s, i) => s.team !== shooter.team && guard(s) && m.board[i].out)) {
    m.board = before
    message = 'Free guard violation · Position restored, shooter removed'
  } else {
    if (!shooter.out && !shooter.touched && shooter.x - R <= HOG) {
      shooter.out = true
      message = 'Hog line · Short stone removed'
    } else if (shooter.out) message = 'Out of play'
    for (const s of m.board) if (s.out && m.stats && !m.simulated && !s.countedOut) { s.countedOut = true; m.stats.outs[s.team]++ } // each stone lost counted once
    m.board = m.board.filter((s) => !s.out)
  }
  m.thrown++
  return message
}
export function finish(m, points = score(m.board)) {
  for (const s of m.board) if (inHouse(s) && m.stats && !s.countedHouse) { s.countedHouse = true; m.stats.house[s.team]++ } // final positions only, once per stone
  m.scores.push(points)
  m.hammers.push(m.hammer)
  for (let i = 0; i < 2; i++) {
    m.total[i] += points[i]
    if (points[i]) m.hammer = 1 - i
  }
  return m.end >= ENDS && m.total[0] !== m.total[1]
}
export function advance(m) {
  m.end++
  m.thrown = 0
  m.board = []
}

// Only settle the simulated stones. Keep the live board and counters intact.
export function forecastLabel(m, { stones, stop }) {
  const preview = { board: stones, thrown: m.thrown }
  const result = { ...stop }
  settle(preview, m.board, result)
  if (preview.board === m.board) return 'RESTORED · free guard'
  if (stop.out) return 'OUT'
  if (result.out) return 'SHORT · hog line'
  const radius = distance(stop)
  if (radius <= 10) return 'on the button'
  const sector = Math.round(Math.atan2(stop.y - Y, stop.x - X) * 4 / Math.PI)
  const direction = ['short', 'short ↖', 'above', 'past ↗', 'past', 'past ↘', 'below', 'short ↙', 'short']
  return Math.round(radius) + 'px from button · ' + direction[sector + 4]
}
