export const X = 1040,
  Y = 364,
  R = 19,
  HOUSE = 143,
  HOG = 680,
  BACK = X + HOUSE,
  HACK = 119,
  DT = 1 / 120
export const weights = { guard: 676, draw: 921, hack: 1100, takeout: 1330, peel: 1690 }
export const speed = (s) => Math.hypot(s.vx, s.vy)
export const distance = (a, b = { x: X, y: Y }) => Math.hypot(a.x - b.x, a.y - b.y)
export const rock = (team, x, y) => ({ team, x, y, vx: 0, vy: 0, spin: 0, rotation: 0 })
// Weight is launch energy in Earth-equivalent pixels: the same weight (same
// release speed) stops weight/(g*pebble) px away, so falling gravity is felt
// on the slider — a button draw needs 921 at 1.00g but only ~147 at 0.16g.
export const velocity = (weight) => Math.sqrt(2 * 210 * weight)
export const weightFor = (distance, ice) => Math.round(distance * ice.g * ice.pebble)
export function launch(team, { angle, spin, weight }, ice) {
  const v = velocity(weight)
  return { ...rock(team, HACK, Y), spin, vx: v * Math.cos(angle), vy: v * Math.sin(angle) }
}
// Sweeping: strength cuts drag and curl; bias (-1..1) is where the brush
// works across the lane, steering the line toward the brushed side.
export function step(stones, ice, brush = null, strength = 0, hit, measure = false, bias = 0) {
  let moving = false
  for (const s of stones) {
    const v = speed(s)
    if (s.out || !v) continue
    const sweep = s === brush ? strength : 0
    let next = Math.max(0, v - 210 * ice.g * ice.pebble * (1 - 0.24 * sweep) * DT)
    if (next < 7) next = 0 // settle threshold: no 35s low-g creep tail
    const curl = (ice.curl * s.spin * (1 - 0.75 * sweep) * 17 * ice.g ** -0.34) / (1 + v / 260)
    const turn = (curl * DT) / Math.max(v, 40)
    let vx = ((s.vx - s.vy * turn) * next) / v,
      vy = ((s.vy + s.vx * turn) * next) / v
    if (sweep && bias) {
      const steer = (bias * sweep * 27 * DT) / Math.max(v, 60)
      const px = -vy * steer
      vx += px
      vy += vx * steer
    }
    s.x += ((vx + s.vx) * DT) / 2
    s.y += ((vy + s.vy) * DT) / 2
    s.vx = vx
    s.vy = vy
    s.rotation += s.spin * DT * Math.min(1.8, v / 80)
    if (
      !measure &&
      (s.y - R <= 202 ||
        s.y + R >= 526 ||
        s.x - R > BACK ||
        s.x < 36 + R ||
        (s.crossed && s.x + R < HOG))
    )
      s.out = true
    if (s.x - R > HOG) s.crossed = true
    if (next && !s.out) moving = true
  }
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i]
    if (a.out) continue
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j]
      if (b.out || Math.abs(a.x - b.x) >= 2 * R) continue
      const d = distance(a, b)
      if (d >= 2 * R || !d) continue
      const nx = (b.x - a.x) / d,
        ny = (b.y - a.y) / d,
        push = (2 * R - d) / 2
      a.x -= nx * push
      a.y -= ny * push
      b.x += nx * push
      b.y += ny * push
      const impulse = 0.955 * ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny)
      if (impulse <= 0) continue
      a.vx -= nx * impulse
      a.vy -= ny * impulse
      b.vx += nx * impulse
      b.vy += ny * impulse
      const transfer = (a.spin - b.spin) * 0.085
      a.spin -= transfer
      b.spin += transfer
      a.touched = b.touched = true
      hit?.(a, b, impulse)
      moving = true
    }
  }
  return moving
}
export function simulate(board, shot, ice, team = 0, trace = false) {
  const shooter = launch(team, shot, ice),
    stones = [...board.map((s) => ({ ...s, touched: false })), shooter],
    path = []
  let contacted = false
  for (let i = 0; i < 3000; i++) {
    const brush = i < (shot.brushSteps || 0) ? shot.strength : 0
    const active = step(stones, ice, shooter, brush, (a,b)=>{ if(a===shooter||b===shooter) contacted=true }, false, i < (shot.brushSteps || 0) ? shot.bias || 0 : 0)
    if (trace && !shooter.out && !contacted) path.push([shooter.x, shooter.y])
    if (!active) break
  }
  return { stones, shooter, path }
}
// Measure lateral drift at the target range, including any planned sweeping.
export function line(weight, spin, ice, x = X, y = Y, brushSteps = 0, strength = 0) {
  const s = launch(0, { angle: 0, weight, spin }, ice),
    list = [s]
  for (let i = 0; s.x < x; i++) {
    if (!step(list, ice, s, i < brushSteps ? strength : 0, null, true)) break
  }
  return Math.atan2(y - Y, x - HACK) - Math.atan2(s.y - Y, s.x - HACK)
}
// Find the softest contact weight by correcting for arc length on slow ice.
export function freezeShot(target, spin, ice) {
  const x = target.x - 2 * R,
    y = target.y
  let weight = (Math.hypot(x - HACK, y - Y) + 2) * ice.g * ice.pebble
  for (let i = 0; i < 4; i++) {
    const angle = line(weight, spin, ice, x, y)
    const { shooter } = simulate([], { weight, angle, spin }, ice)
    if (shooter.out) break
    weight += (x + 2 - shooter.x) * ice.g * ice.pebble
  }
  weight = Math.round(weight)
  return { weight, angle: line(weight, spin, ice, x, y), spin }
}

export function drawPreset(ice, spin = 1) {
  // Repair R3: solve the preset on the real arc. weightFor() alone stopped
  // up to 80.77px off on high-curl low-g ice (Ocean 0.16g).
  return solveWeight(weights.draw, spin, ice)
}

export function compareThrow(earth, moon) {
  const shot = drawPreset(earth)
  return [earth, moon].map((surface) => ({
    g: surface.g, ...simulate([], shot, surface, 0, true),
  }))
}

// The trace ends before contact or exit. Measure only that free part of the
// flight, while the stop includes all subsequent collisions.
export function forecast(board, shot, ice, team = 0) {
  const { shooter, stones, path } = simulate(board, shot, ice, team, true)
  const [x, y] = path.at(-1) ?? [HACK, Y]
  return {
    path, stones, stop: shooter,
    drift: Math.round(y - Y - Math.tan(shot.angle) * (x - HACK)),
    hang: path.length * DT,
  }
}

// Preset weight solver (Sybil DeepSeek review): bracket + bisect on simulate(),
// because high-curl low-g arcs stop short of weightFor() and overshoot goes out.
export function solveWeight(distancePx, spin, ice, x = X, y = Y) {
  const evaluate = (weight) => {
    const angle = line(weight, spin, ice, x, y)
    const { shooter } = simulate([], { weight, angle, spin }, ice)
    return { weight, angle, shooter, err: shooter.x - x, ok: !shooter.out }
  }
  let lo = evaluate(weightFor(distancePx, ice) * 0.7)
  let hi = evaluate(weightFor(distancePx, ice) * 1.45)
  let best = [lo, hi].filter((r) => r.ok).sort((a, b) => Math.abs(a.err) - Math.abs(b.err))[0] || lo
  for (let i = 0; i < 18; i++) {
    const mid = evaluate((lo.weight + hi.weight) / 2)
    if (mid.ok && Math.abs(mid.err) < Math.abs(best.err)) best = mid
    if (!mid.ok || mid.err > 0) hi = mid
    else lo = mid
    if (Math.abs(best.err) <= 4) break
  }
  return { weight: best.weight, angle: best.angle, spin } // exact: rounding can push high-curl arcs out
}
