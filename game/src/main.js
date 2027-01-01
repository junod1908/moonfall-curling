import { ice, seeded, gravity, carryFactor, curlBoost, ENDS } from './data-rinks.js'
import { skips } from './data-skips.js'
import { drills } from './data-drills.js'
import {
  X,
  Y,
  HACK,
  DT,
  weights,
  weightFor,
  drawPreset, compareThrow, forecast,
  speed,
  rock,
  line,
  freezeShot,
  launch,
  step,
  simulate,
  distance,
} from './physics.js'
import { match, turn, settle, finish, advance, recordShot } from './rules.js'
import { plan, calls } from './ai-skip.js'
import { sheet, oval } from './render-sheet.js'
import { stone, trail, prediction, coral, dust, comparison } from './render-stones.js'
import { refresh, modal, updateMeters } from './hud.js'
import { mix, tick, clack, chime } from './audio.js'
import { bind, clearSweep, sweepControl } from './input.js'

const c = document.querySelector('canvas').getContext('2d')
const s = {
  stack: [],
  skip: skips[0],
  rink: 0,
  mute: false,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
}
let rng,
  elapsed = 0,
  acc = 0,
  impact = null
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
function preset(call) {
  const raise = s.mode === 'drill' && s.drill.type === 'Raise the Guard' && call === 'takeout'
  const target = raise ? s.m.board[0] : s.m.board
    .filter((r) => !r.out && r.team !== turn(s.m))
    .sort((a, b) => distance(a) - distance(b))[0]
  const aimed = (call === 'freeze' || call === 'takeout') && target
  if ((call === 'freeze' || call === 'takeout') && !target) call = 'draw' // no empty-target calls
  s.call = call
  const x = aimed ? target.x : call === 'guard' ? 788 : X
  const y = aimed ? target.y : call === 'guard' && target ? Math.max(250, Math.min(478, target.y)) : Y
  const weight = weightFor(weights[call] ?? 880, s.ice)
  const spin = s.shot?.spin || 1
  s.shot = call === 'draw' ? drawPreset(s.ice, spin)
    : call === 'freeze' ? freezeShot(target, spin, s.ice)
    : { weight, spin, angle: line(weight, spin, s.ice, x, y) }
  // Search nearby lines/weights for one that actually reaches the called
  // stone; if the cluster blocks every line, say so instead of pretending.
  let blocked = false
  if (aimed) {
    let bestShot = s.shot, bestGap = Infinity
    for (const wScale of [0.85, 1, 1.15, 1.3])
      for (const aOff of [-0.05, -0.025, 0, 0.025, 0.05]) {
        const cand = { weight: Math.min(1750, s.shot.weight * wScale), spin, angle: s.shot.angle + aOff } // never above slider max
        const sim = simulate(s.m.board, cand, s.ice, turn(s.m))
        const gap = distance(sim.shooter, target)
        const hit = sim.stones[s.m.board.indexOf(target)]?.touched
        const scoreGap = hit ? gap - 500 : gap
        if (scoreGap < bestGap) { bestGap = scoreGap; bestShot = cand }
      }
    s.shot = bestShot
    blocked = bestGap > 60
  }
  s.target = { x, y, label: raise ? 'target: marked red guard' : aimed ? (blocked ? 'target blocked — peel or guard instead' : call === 'takeout' ? 'target: opponent shot rock' : 'target: opponent stone to freeze') : call === 'guard' ? 'target: guard line' : 'target: button' }
  s.forecast = null
}
function prepare() {
  // Gravity drops at the half-end break: stones 9-16 ride the next step.
  s.ice = ice(s.m.end, s.rink, s.m.thrown >= 8 ? 1 : 0)
  s.nextG = gravity[Math.min(s.m.end * 2, gravity.length - 1)]
  clearSweep(s)
  s.example = s.m.end === 1 && !s.m.thrown && s.mode !== 'drill'
    ? compareThrow(s.ice, ice(ENDS, s.rink, 1)) : null
  if (s.m.thrown === 0 && !s.example && s.mode !== 'drill') {
    s.message = (s.m.end > ENDS ? 'EXTRA · Gravity holds' : 'END ' + s.m.end + ' · ' + s.ice.event.name) +
      ' — ' + s.ice.g.toFixed(2) + 'g · free ice ×' + carryFactor(s.ice.g).toFixed(1) + ' · curl +' + curlBoost(s.ice.g) + '%'
    s.noticeTime = 4.5
  } else if (s.m.thrown === 8 && s.mode !== 'drill' && s.m.end <= ENDS) {
    const before = gravity[s.ice.gStep - 1]
    s.message = 'GRAVITY DROP · ' + before.toFixed(2) + 'g → ' + s.ice.g.toFixed(2) +
      'g — same weight now carries ×' + (before / s.ice.g).toFixed(2) + ' farther. Dial down!'
    s.noticeTime = 4.5
  }
  s.hot = false
  s.forecast = null
  s.heat = 0
  s.dust = []
  s.shot = null
  s.ai = s.mode === 'ai' && turn(s.m) === 1
  if (s.ai) {
    Object.assign(s, plan(s.m, s.ice, s.skip, rng))
    s.phase = 'plan'
    s.timer = 1.4
  } else {
    s.intent = null
    s.quote = null
    s.phase = 'aim'
    preset(s.mode === 'drill' ? s.drill.call : 'draw')
    // Advanced drills start on the centre line so the player reads the bend.
    if (s.mode === 'drill' && s.drill.end > 1) s.shot.angle = 0
  }
  refresh(s)
}
function start(mode) {
  if (mode !== 'ai') s.skip = skips[0]
  s.stack = []
  s.mode = mode
  s.m = match()
  s.cover = false
  s.frozen = false
  s.message = ''
  rng = seeded(mode === 'drill' ? s.drill.seed : 194101 + s.rink * 29 + skips.indexOf(s.skip))
  if (mode === 'drill') {
    s.m.end = s.drill.end
    s.m.board = structuredClone(s.drill.stones)
    s.m.thrown = 6
    s.rink = 0
  }
  impact = null
  prepare()
  modal(s)
}
function release() {
  const m = s.m
  s.before = structuredClone(m.board)
  s.shooter = launch(turn(m), s.shot, s.ice)
  m.board.push(s.shooter)
  s.example = null
  s.phase = 'slide'
  s.launchSpeed = speed(s.shooter)
  s.frames = 0
  s.message = ''
  acc = 0
  refresh(s)
}
function announce(id) {
  clearSweep(s)
  s.stack.push(id)
  modal(s)
}
function end(points) {
  const done = finish(s.m, points)
  s.phase = 'end'
  s.message = ''
  s.brushing = false
  refresh(s)
  announce(done ? 'won' : 'score')
  chime()
}
function landed() {
  const target = s.m.board[0]
  s.message = settle(s.m, s.before, s.shooter)
  recordShot(s.m, s.shooter)
  clearSweep(s)
  if (s.mode === 'drill') {
    s.passed = s.drill.pass(s.shooter, s.m.board, target, s.before[0])
    if (s.passed) chime()
    s.phase = 'end'
    refresh(s)
    announce('result')
  } else if (s.m.thrown >= 16) end()
  else {
    s.noticeTime = 2.6
    prepare()
  }
}
function collision(a, b, power) {
  if (s.frozen || s.cover) return
  clack(power)
  if (!s.reduced && power > 65) impact = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, time: 0.29 }
}
function slide() {
  const r = s.shooter
  const { strength, bias, offLane } = sweepControl(s, r, speed(r) / s.launchSpeed)
  s.brushing = strength > 0
  s.brushPos = s.brushing ? [r.x + 48, r.y + bias * 34] : null
  s.sweepInfo = offLane ? 'Off lane · hold inside the dashed oval ahead of the stone' : ''
  if (s.brushing) {
    s.m.stats.sweep[r.team] += DT
    const direction = bias < 0 ? 'Steering up' : bias > 0 ? 'Steering down' : 'Centred'
    s.sweepInfo = direction + ' · curl −' + Math.round(75 * strength) + '% · drag −' + Math.round(24 * strength) + '%'
  }
  const heating = s.brushing ? 0.52 * (0.5 + strength) : -0.34 // R3: AI heats like the player
  s.heat = clamp(s.heat + heating * DT * Math.sqrt(s.ice.g), 0, 1)
  if (s.heat === 1) s.hot = true
  if (s.heat < 0.4) s.hot = false
  const active = step(s.m.board, s.ice, r, strength, collision, false, bias)
  // Regolith dust: kicked up by the stone and brush, hangs longer as g falls.
  if (!r.out && speed(r) > 24) {
    const rate = (1.25 - s.ice.g) * s.ice.dust * (s.brushing ? 2.2 : 1)
    if (Math.random() < rate * 0.85)
      s.dust.push({
        x: r.x - 14 + Math.random() * 10, y: r.y + (Math.random() - 0.5) * 30,
        vx: -speed(r) * 0.08 * Math.random(), vy: (Math.random() - 0.7) * 26,
        life: 0, max: (0.7 + Math.random()) / Math.sqrt(s.ice.g), r: 2 + Math.random() * 5 * (1.3 - s.ice.g),
      })
  }
  if (s.dust.length > 260) s.dust.splice(0, s.dust.length - 260)
  if (s.brushing) {
    const last = s.trail.at(-1)
    if (last && Math.hypot(last[0] - r.x, last[1] - r.y) > 10) s.trail = []
    s.trail.push([r.x, r.y])
  } else s.trail.length = 0
  s.frames++
  if (!active) landed()
}
function action(k, value) {
  if (!s.cover && s.frozen && k !== 'aim' && k !== 'mute') s.frozen = false
  if (k === 'mute') {
    s.mute = !s.mute
    refresh(s)
    return
  }
  if (k === 'aim' || k === 'angle' || k === 'weight') {
    if (s.phase !== 'aim') return
    if (k === 'weight') {
      s.shot.weight = clamp(value, 40, 1750)
    } else {
      s.shot.angle = clamp(
        k === 'aim' ? Math.atan2(value[1] - Y, Math.max(value[0], 700) - HACK) : s.shot.angle + value,
        -0.45,
        0.45,
      )
      const x = k === 'aim' ? Math.max(value[0], 700) : X
      s.target = { x, y: Y + Math.tan(s.shot.angle) * (x - HACK), label: 'aim line' }
    }
    s.forecast = null
    updateMeters(s)
    return
  }
  tick()
  const top = s.stack.at(-1)
  if (k === 'back') {
    if (['result', 'score', 'won'].includes(top)) return
    s.stack.pop()
    modal(s)
    return
  }
  if (k === 'play') return announce('modes')
  if (s.cover && !top) return
  if (['pause', 'help', 'ai', 'local', 'drills', 'home', 'restart', 'concede'].includes(k))
    return announce(k)
  if (k === 'motion') {
    s.reduced = !s.reduced
    modal(s)
    return
  }
  if (k.startsWith('skip')) {
    s.skip = skips[+k.slice(4)]
    s.rink = s.skip.home
    modal(s)
    return
  }
  if (k.startsWith('ice')) {
    s.rink = +k.slice(3)
    modal(s)
    return
  }
  if (k === 'start') return start(top === 'won' ? s.mode : top)
  if (k === 'climb') {
    s.skip = skips[skips.indexOf(s.skip) + 1]
    s.rink = s.skip.home
    return start('ai')
  }
  if (k === 'list') {
    stage('cover')
    s.stack = ['modes']
    return announce('drills')
  }
  if (k.startsWith('drill') || k === 'more' || k === 'retry') {
    if (k === 'more') s.drill = drills[(drills.indexOf(s.drill) + 1) % drills.length]
    if (k.startsWith('drill')) s.drill = drills[+k.slice(5)]
    return start('drill')
  }
  if (k === 'title' || (k === 'yes' && top === 'home')) return stage('cover')
  if (k === 'yes') {
    if (top === 'restart') return start(s.mode)
    s.stack = []
    s.m.board = s.phase === 'slide' ? s.before : s.m.board
    return end(s.mode === 'local' && turn(s.m) === 1 ? [2, 0] : [0, 2])
  }
  if (k === 'next') {
    s.stack = []
    s.frozen = false
    advance(s.m)
    prepare()
    modal(s)
    return
  }
  if (s.phase !== 'aim' || top) return
  if (k === 'release') return release()
  if (k in calls) preset(k)
  if (k === 'out' || k === 'in') s.shot.spin = k === 'out' ? -1 : 1
  s.forecast = null
  refresh(s)
}
function stage(kind) {
  s.skip = skips[0]
  s.rink = 0
  start('ai')
  s.cover = kind === 'cover'
  s.frozen = true
  const m = s.m
  if (kind === 'score' || kind === 'aim' || kind === 'sweep') {
    // Screenshot staging for aim/sweep/score views only — never the cover.
    // Nine ends on the board so the 10-end scale is visible, not just titled.
    for (const result of [[0, 2], [2, 0], [0, 1], [3, 0], [0, 1], [1, 0], [0, 2], [2, 0], [1, 0]]) { finish(m, result); advance(m) }
    m.hammer = 0
    m.thrown = kind === 'score' ? 16 : 11
    m.stats = { shots: kind === 'score' ? [80, 80] : [77, 78], house: [16, 14], hits: [14, 15], outs: [7, 6], sweep: [24.6, 27.1] }
    m.board = [
      [0, 1000, 312], [1, 1099, 405], [0, 962, 429], [1, 1048, 372], [1, 1140, 322],
      [0, 1066, 476], [1, 799, 423], [0, 864, 278], [1, 930, 318], [0, 1012, 430], [1, 882, 462],
    ].map(([t, x, y], i) => ({ ...rock(t, x, y), rotation: i * 1.37, crossed: true }))
  }
  if (kind === 'aim') {
    // End 10 after the last drop: the draw arc bends visibly into the house.
    m.board = [[1, 700, 470], [0, 1132, 472], [1, 1110, 292], [0, 812, 478]].map((a) => rock(...a))
  }
  if (kind === 'cover') {
    // Cover hybrid: a real mid-match sheet, not a diagram. Six ends scored,
    // end 7 in play, both teams' stones in/around the house, brush trail
    // behind the sliding stone, ghost STOP vs OUT curved on the same ice.
    for (const result of [[0, 2], [2, 0], [0, 1], [3, 0], [0, 1], [1, 0]]) { finish(m, result); advance(m) }
    m.hammer = 0; m.thrown = 11
    m.board = [
      [0, 1006, 402], [1, 1092, 438], [0, 958, 452], [1, 1046, 364], [1, 1136, 402],
      [0, 1064, 468], [1, 806, 430], [0, 872, 282], [1, 936, 322], [0, 1018, 438],
    ].map(([t, x, y], i) => ({ ...rock(t, x, y), rotation: i * 1.37, crossed: true }))
    s.ice = ice(m.end, s.rink, 1)
    const coverShot = { weight: 921, angle: -0.12, spin: 1 }
    s.example = [ice(1, s.rink, 0), ice(ENDS, s.rink, 1)].map((surface) => ({ g: surface.g, ...simulate([], coverShot, surface, 0, true) }))
    s.shooter = { ...rock(0, 620, 392), rotation: 0.4 }
    s.trail = Array.from({ length: 26 }, (_, i) => [330 + i * 11.5, 364 + Math.sin(i / 5) * 16 + i * 1.1])
    s.brushing = true; s.brushPos = [668, 392]
    s.message = ''
    refresh(s)
    return
  }
  prepare()
  s.message = ''
  if (kind === 'score') {
    m.board.push(rock(0, 1037, 354))
    m.board[3].x = 1104
    m.board[3].y = 363
    end()
    return
  }
  if (kind === 'aim') {
    s.call = 'draw'
    s.target = { x: X, y: Y, label: 'target: button' }
    s.forecast = null
    s.shot = drawPreset(s.ice, 1)
    refresh(s)
    return
  }
  // Sweep view: a low-g draw mid-slide, brush trail bending with the stone.
  s.call = 'draw'
  s.shot = drawPreset(s.ice, 1)
  release()
  while (s.shooter.x < 470 && s.phase === 'slide') {
    s.press = { point: [s.shooter.x + 48, s.shooter.y] }
    slide()
  }
  s.press = null
  updateMeters(s)
}
let lastFrame
function render() {
  // Skip compositing the static sheet while the menu or aim is unchanged.
  const key = [s.phase, s.m, s.m.thrown, s.ice, s.forecast, c.canvas.width, c.canvas.height, s.skip, s.cover]
  const still = (s.frozen || s.phase !== 'slide') && !impact
  if (still && lastFrame && key.every((v, i) => v === lastFrame[i])) return
  lastFrame = still ? key : null
  c.save()
  if (impact) {
    const t = impact.time
    c.translate(2 * Math.sin(t * 106) * (t / 0.29) ** 2, 0)
  }
  sheet(c, s.ice)
  if (s.example) comparison(c, s.example, s.cover)
  if (!s.cover && (s.phase === 'aim' || s.phase === 'plan')) {
    s.forecast ??= forecast(s.m.board, s.shot, s.ice, turn(s.m))
    prediction(c, s.forecast.path, s.forecast.stop)
    if (s.target && s.phase === 'aim') {
      c.save()
      c.strokeStyle = '#ffb02e'
      c.lineWidth = 3
      c.setLineDash([5, 5])
      c.beginPath()
      c.arc(s.target.x, s.target.y, 27, 0, Math.PI * 2)
      c.stroke()
      c.restore()
    }
    stone(c, launch(turn(s.m), s.shot, s.ice), s.ai || turn(s.m) ? s.skip.color : coral, s.ice.g, turn(s.m) ? s.skip.emblem : null)
  }
  if (s.dust?.length) dust(c, s.dust)
  if (s.phase === 'slide' || s.cover) {
    trail(c, s.trail || [], s.brushing, s.shooter, s.frozen ? 0 : elapsed, s.brushPos)
    if (!s.ai && !s.cover && !s.shooter.out) {
      c.save()
      c.beginPath()
      c.ellipse(s.shooter.x + 48, s.shooter.y, 46, 34, 0, 0, Math.PI * 2)
      c.setLineDash([6, 6])
      c.strokeStyle = s.brushing ? '#ffb02e' : '#ffffff88'
      c.lineWidth = 2.5
      c.stroke()
      c.setLineDash([])
      c.font = '800 13px Arial'
      const lx = Math.min(s.shooter.x + 8, 1170), ly = Math.max(222, s.shooter.y - 52)
      c.fillStyle = 'rgba(18,51,78,.82)'
      c.fillRect(lx - 6, ly - 15, 104, 21)
      c.fillStyle = '#ffffff'
      c.fillText('SWEEP LANE', lx, ly)
      c.restore()
    }
  }
  for (const r of s.m.board) if (!r.out) stone(c, r, r.team ? s.skip.color : coral, s.ice.g, r.team ? s.skip.emblem : null)
  if (s.mode === 'drill' && s.phase === 'aim') {
    const t = s.m.board[0]
    c.beginPath()
    c.arc(t.x, t.y, 26, 0, Math.PI * 2)
    c.strokeStyle = '#1b344a'
    c.lineWidth = 2
    c.setLineDash([4, 4])
    c.stroke()
  }
  if (impact)
    for (let i = 0; i < 10; i++) {
      const d = (0.29 - impact.time) * (100 + i * 15)
      oval(
        c,
        impact.x + Math.sin(i * 7) * d,
        impact.y + Math.cos(i * 7) * d,
        impact.time * 11,
        impact.time * 11,
        'white',
      )
    }
  c.restore()
}
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  const live = !s.frozen && !s.stack.length
  if (live) {
    elapsed += dt
    if (impact && (impact.time -= dt) <= 0) impact = null
    if (s.message && (s.noticeTime -= dt) <= 0) {
      s.message = ''
      document.querySelector('#notice').textContent = ''
    }
    if (s.dust?.length) {
      for (const d of s.dust) { d.life += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 30 * s.ice.g * dt }
      s.dust = s.dust.filter((d) => d.life < d.max)
    }
    if (s.phase === 'plan' && (s.timer -= dt) <= 0) release()
    if (s.phase === 'slide') {
      acc += ((dt * 1.17) / Math.sqrt(s.ice.g)) * (Math.max(0, ...s.m.board.filter((r) => !r.out).map(speed)) < 60 ? 3 : 1) // fast-forward the slow tail
      while (acc >= DT && s.phase === 'slide') {
        slide()
        acc -= DT
      }
      updateMeters(s)
    }
  }
  mix(
    s.ice.g,
    live && s.phase === 'slide' ? Math.max(0, ...s.m.board.filter((r) => !r.out).map(speed)) : 0,
    live && s.brushing,
    s.mute,
  )
  render()
  requestAnimationFrame(frame)
}
bind(s, action)
const shot = new URLSearchParams(location.search).get('shot')
s.shotMode = shot
stage(['aim', 'sweep', 'score'].includes(shot) ? shot : 'cover')
requestAnimationFrame(frame)
