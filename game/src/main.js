import { ice, seeded } from './data-rinks.js'
import { skips } from './data-skips.js'
import { drills } from './data-drills.js'
import {
  X,
  Y,
  HACK,
  DT,
  weights,
  speed,
  rock,
  line,
  freezeShot,
  launch,
  step,
  simulate,
  distance,
} from './physics.js'
import { match, turn, settle, finish, advance } from './rules.js'
import { plan, calls } from './ai-skip.js'
import { sheet, oval } from './render-sheet.js'
import { stone, hero, trail, prediction, coral } from './render-stones.js'
import { refresh, modal, updateMeters } from './hud.js'
import { mix, tick, clack, chime } from './audio.js'
import { bind } from './input.js'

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
  s.call = call
  const target = s.m.board
    .filter((r) => call === 'freeze' || r.team !== turn(s.m))
    .sort((a, b) => distance(a) - distance(b))[0]
  const aimed = (call === 'freeze' || call === 'takeout') && target
  const x = aimed ? target.x : X
  const y = aimed ? target.y : Y
  const weight = weights[call] ?? 880
  const spin = s.shot?.spin || 1
  s.shot =
    aimed && call === 'freeze'
      ? freezeShot(target, spin, s.ice)
      : { weight, spin, angle: line(weight, spin, s.ice, x, y) }
  s.path = null
}
function prepare() {
  s.ice = ice(s.m.end, s.rink)
  s.hot = false
  s.path = null
  s.heat = 0
  s.hold = false
  s.brushing = false
  s.trail = []
  s.shot = null
  s.ai = s.mode === 'ai' && turn(s.m) === 1
  if (s.ai) {
    Object.assign(s, plan(s.m, s.ice, s.skip, rng))
    s.phase = 'plan'
    s.timer = 1.4
  } else {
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
  s.phase = 'slide'
  s.frames = 0
  s.message = ''
  acc = 0
  refresh(s)
}
function announce(id) {
  s.hold = false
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
  s.hold = false
  s.brushing = false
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
  const want = s.ai ? s.frames < s.shot.brushSteps : s.hold
  s.brushing = !!(want && !s.hot && !r.out && speed(r) > 0)
  const strength = s.brushing ? (s.ai ? s.shot.strength : 1) : 0
  s.heat = clamp(s.heat + (s.brushing ? 0.52 : -0.34) * DT * Math.sqrt(s.ice.g), 0, 1)
  if (s.heat === 1) s.hot = true
  if (s.heat < 0.4) s.hot = false
  const active = step(s.m.board, s.ice, r, strength, collision)
  if (s.brushing) {
    const last = s.trail.at(-1)
    if (last && Math.hypot(last[0] - r.x, last[1] - r.y) > 10) s.trail = []
    s.trail.push([r.x, r.y])
  } else if (s.trail.length) s.trail.splice(0, 5)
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
      s.shot.weight = clamp(value, 430, 1750)
      updateMeters(s)
    } else
      s.shot.angle = clamp(
        k === 'aim' ? Math.atan2(value[1] - Y, value[0] - HACK) : s.shot.angle + value,
        -0.45,
        0.45,
      )
    s.path = null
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
  if (k.startsWith('w-')) s.shot.weight = weights[k.slice(2)]
  s.path = null
  refresh(s)
}
function stage(kind) {
  s.skip = skips[0]
  s.rink = 0
  start('ai')
  s.cover = kind === 'cover'
  s.frozen = true
  const m = s.m
  for (const result of [
    [0, 2],
    [2, 0],
    [0, 1],
    [3, 0],
    [0, 1],
  ]) {
    finish(m, result)
    advance(m)
  }
  m.thrown = 11
  m.board = [
    [0, 1000, 312],
    [1, 1099, 405],
    [0, 962, 429],
    [1, 1048, 372],
    [1, 1140, 322],
    [0, 1066, 476],
    [1, 799, 423],
    [0, 864, 278],
  ].map(([t, x, y], i) => ({ ...rock(t, x, y), rotation: i * 1.37, crossed: true }))
  if (kind === 'aim') {
    finish(m, [2, 0])
    advance(m)
    finish(m, [0, 2])
    advance(m)
    m.thrown = 11
    m.board = [
      [1, 1050, 350],
      [1, 776, 363],
      [0, 898, 266],
      [0, 1130, 314],
      [1, 994, 285],
    ].map((a) => rock(...a))
  }
  prepare()
  if (kind === 'score') {
    m.thrown = 16
    m.board.push(rock(0, 1037, 354))
    m.board[3].x = 1104
    m.board[3].y = 363
    end()
    return
  }
  if (kind === 'aim') {
    s.call = 'takeout'
    s.shot = { weight: 1110, spin: 1, angle: line(1110, 1, s.ice, 1050, 350) }
    refresh(s)
    return
  }
  s.call = 'draw'
  s.shot = { spin: 1, weight: 735, angle: -0.065 }
  release()
  s.hold = true
  while (s.shooter.x < (s.cover ? 715 : 625)) slide()
  updateMeters(s)
}
let lastFrame
function render() {
  // Skip compositing the static sheet while the menu or aim is unchanged.
  const key = [s.phase, s.m, s.m.thrown, s.ice, s.path, c.canvas.width, c.canvas.height, s.skip, s.cover]
  const still = (s.frozen || s.phase !== 'slide') && !impact
  if (still && lastFrame && key.every((v, i) => v === lastFrame[i])) return
  lastFrame = still && ((s.phase !== 'aim' && s.phase !== 'plan') || s.path) ? key : null
  c.save()
  if (impact) {
    const t = impact.time
    c.translate(2 * Math.sin(t * 106) * (t / 0.29) ** 2, 0)
  }
  sheet(c, s.ice)
  if (s.phase === 'aim' || s.phase === 'plan') {
    if (!s.path) s.path = simulate(s.m.board, s.shot, s.ice, turn(s.m), true).path
    prediction(c, s.path)
    stone(c, launch(turn(s.m), s.shot, s.ice), s.ai || turn(s.m) ? s.skip.color : coral, s.ice.g)
  }
  if (s.phase === 'slide') trail(c, s.trail, s.brushing, s.shooter, s.frozen ? 0 : elapsed)
  for (const r of s.m.board) if (!r.out) stone(c, r, r.team ? s.skip.color : coral, s.ice.g)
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
  if (s.cover) hero(c)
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
      refresh(s)
    }
    if (s.phase === 'plan' && (s.timer -= dt) <= 0) release()
    if (s.phase === 'slide') {
      acc += (dt * 1.17) / Math.sqrt(s.ice.g)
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
stage(['aim', 'sweep', 'score'].includes(shot) ? shot : 'cover')
requestAnimationFrame(frame)
