import { HACK, X, Y, HOUSE, BACK } from './physics.js'
import { oval, gradient } from './render-sheet.js'
import { seeded } from './data-rinks.js'
export const coral = '#ff4938'
export function stone(c, s, color, g, emblem = null) {
  const { x, y } = s
  c.save()
  c.translate(x, y)
  oval(c, 8 / g ** 0.43, 9, 22 / g ** 0.19, 16, '#08274a42')
  oval(c, 3, 5, 20, 19, '#06172cc9')
  oval(c, 0, 0, 20, 20, '#0c1a2b')
  oval(c, 0, -1, 18.6, 18.6, gradient(c, -12, -17, 14, 16, '#fff', '#b6c6ce', '#405165', '#9fb2bf'))
  oval(c, 0, -2, 15.8, 15.8, '#192331')
  oval(c, 0, -3, 14.8, 14.8, color)
  oval(c, -3, -7, 10, 7, '#ffffff40')
  c.translate(0, -3)
  c.rotate(s.rotation)
  c.lineCap = 'round'
  function bar(y, w, col) {
    c.beginPath()
    c.moveTo(-9, y)
    c.lineTo(9, y)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  bar(2, 9, '#07121bc9')
  bar(-1, 7, color)
  bar(-3, 2, '#ffffffe0')
  if (s.team) bar(7, 2, '#ffffffca')
  if (emblem) {
    c.fillStyle = '#ffffff'
    c.strokeStyle = '#ffffff'
    c.lineWidth = 2
    c.beginPath()
    if (emblem === 'ring') c.arc(0, -1, 4.5, 0, Math.PI * 2)
    else if (emblem === 'diamond') { c.moveTo(0, -6); c.lineTo(5, -1); c.lineTo(0, 4); c.lineTo(-5, -1); c.closePath() }
    else if (emblem === 'chevron') { c.moveTo(-6, 2); c.lineTo(0, -5); c.lineTo(6, 2) }
    else if (emblem === 'cross') { c.moveTo(-5, -1); c.lineTo(5, -1); c.moveTo(0, -6); c.lineTo(0, 4) }
    else if (emblem === 'bolt') { c.moveTo(2, -7); c.lineTo(-4, 0); c.lineTo(0, 0); c.lineTo(-2, 5); c.lineTo(4, -2); c.lineTo(0, -2); c.closePath() }
    else if (emblem === 'moon') c.arc(1, -1, 5, 0.7, 5.6)
    else if (emblem === 'star') { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; c.lineTo(Math.cos(a) * 6, -1 + Math.sin(a) * 6) } c.closePath() }
    else { c.moveTo(-6, -1); c.lineTo(6, -1) }
    if (['diamond', 'bolt', 'star'].includes(emblem)) c.fill()
    else c.stroke()
  }
  c.restore()
}
// Regolith dust kicked off the sheet; grains hang and settle slowly at low g.
export function dust(c, grains) {
  c.save()
  for (const d of grains) {
    const fade = 1 - d.life / d.max
    oval(c, d.x, d.y, d.r * (1 + d.life * 0.7), d.r * 0.62 * (1 + d.life * 0.7), `rgba(216,198,170,${0.5 * fade})`)
  }
  c.restore()
}
export function trail(c, points, brush, s, frame, brushPos = null) {
  if (points.length < 2) return
  c.save()
  const first = points[0],
    last = points.at(-1)
  const stripe = (dy, w, col) => {
    const fade = gradient(c, ...first, ...last, col + '00', col + '98', col + 'ff')
    c.strokeStyle = fade
    c.lineWidth = w
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y + dy)
    c.stroke()
  }
  stripe(0, 34, '#89e0f7')
  stripe(3, 24, '#1999ce')
  stripe(0, 16, '#46eeff')
  stripe(0, 8, '#adffff')
  for (let i = -16; i <= 16; i += 4) stripe(i, i % 8 ? 1 : 3, '#ffffff')
  const rand = seeded(837)
  for (let i = 0; i < 100; i++) {
    const [x, y] = points[Math.floor(points.length * Math.sqrt(rand()))]
    const r = rand() * 2.8
    oval(c, x, y + rand() * 64 - 32, r, r, '#ffffffdf')
  }
  if (brush) {
    const bx = brushPos ? brushPos[0] : s.x + 39
    const by = brushPos ? brushPos[1] : s.y
    c.translate(bx, by + Math.sin(frame * 30) * 13)
    c.rotate(0.22)
    c.fillStyle = '#12334e'
    c.fillRect(-9, -30, 19, 60)
    c.fillStyle = '#ff9536'
    c.fillRect(-6, -27, 11, 54)
    c.rotate(-0.85)
    c.fillStyle = '#1e3047'
    c.fillRect(-5, -102, 10, 105)
    c.fillStyle = '#f9cd79'
    c.fillRect(-3, -81, 5, 68)
  }
  c.restore()
}
export function prediction(c, path, stop) {
  // Repair R3: honest full ghost path to the stop ring / exit. The old 60%
  // truncation contradicted the OUT label in judge screenshots. Dots fade
  // with distance so the finish is shown, not solved to a pinpoint.
  if (path.length > 1) { c.save(); c.strokeStyle = '#ffffff66'; c.lineWidth = 2; c.setLineDash([2, 7]); c.beginPath(); path.forEach(([x,y],i)=> i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke(); c.restore() }
  let last = [0, 0]
  path.forEach((p, i) => {
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 17) return
    const fade = 1 - 0.55 * (i / Math.max(1, path.length - 1))
    oval(c, ...p, 5, 5, `rgba(255,255,255,${0.85 * fade})`)
    oval(c, ...p, 3.7, 3.7, `rgba(23,44,75,${fade})`)
    last = p
  })
  if (stop && path.length) {
    // connector from free-flight end (contact/exit) to the honest stop
    c.save(); c.strokeStyle = stop.out ? '#ff5a4e99' : '#ffb02e99'; c.lineWidth = 2; c.setLineDash([3, 6]);
    c.beginPath(); c.moveTo(...path.at(-1)); c.lineTo(stop.x, stop.y); c.stroke(); c.restore()
  }
  if (stop) {
    c.save()
    c.strokeStyle = stop.out ? '#ff5a4e' : '#ffb02e'
    c.lineWidth = 3
    c.setLineDash([6, 5])
    c.beginPath(); c.arc(stop.x, stop.y, 24, 0, Math.PI * 2); c.stroke()
    c.setLineDash([])
    c.font = '800 13px Arial'
    c.fillStyle = stop.out ? '#ff5a4e' : '#ffb02e'
    c.fillText(stop.out ? 'OUT' : 'STOP', Math.min(Math.max(stop.x - 16, 40), 1200), Math.max(stop.y - 32, 218))
    c.restore()
  }
}
let granite
export function hero(c) {
  if (!granite) {
    granite = document.createElement('canvas')
    granite.width = 840
    granite.height = 540
    const b = granite.getContext('2d')
    b.scale(2, 2)
    b.translate(210, 170)
    b.rotate(-0.115)
    sculpt(b)
  }
  c.drawImage(granite, 14, 248, 368, 237)
}
function sculpt(c) {
  const rand = seeded(117)
  const metal = gradient(
    c,
    -181,
    0,
    182,
    0,
    '#24364d',
    '#8292a4',
    '#ccd3d7',
    '#84929d',
    '#454f5a',
    '#1a2435',
    '#71889b',
  )
  function path(d, fill) {
    const p = new Path2D(d)
    c.fillStyle = fill
    c.fill(p)
    return p
  }
  oval(c, 0, 61, 183, 37, '#01091b99')
  c.save()
  const body = path(
    'M-180 -14 Q-179 -62 -99 -70 L108 -70 Q180 -56 180 -16 L180 11 C179 100 -176 100 -180 13Z',
    metal,
  )
  c.clip(body)
  for (let i = 0; i < 21000; i++) {
    c.fillStyle = ['#eef8ff72', '#020913a0', '#0c162975', '#ffffff50'][i % 4]
    c.fillRect(rand() * 366 - 183, rand() * 145 - 73, rand() * 3 + 0.5, rand() * 2.6 + 0.7)
  }
  path('M-186 -19 C-140 49 141 49 186 -19 L187 16 C119 87 -126 83 -186 9Z', '#030c1bb0')
  path('M-186 -20 C-140 48 141 48 186 -20 C148 53 -150 56 -186 -20', '#ffffffbc')
  path('M-182 9 C-125 81 135 82 184 9 C136 88 -146 86 -182 9', '#e5f8ff94')
  c.restore()
  oval(c, 0, -48, 148, 42, '#172032')
  oval(
    c,
    0,
    -51,
    144,
    41,
    gradient(c, -145, 0, 144, 0, '#851415', '#ff5730', '#ff2818', '#740b13', '#ff5a3d'),
  )
  oval(c, 0, -58, 138, 36, gradient(c, 0, -95, 0, -19, '#ffaaa0', '#ff361c', '#ec2116', '#ff5937'))
  oval(c, 0, -59, 110, 24, '#ab0f16')
  oval(c, 0, -56, 108, 22, '#e01b12')
  oval(c, 11, -53, 90, 13, '#5e0915a0')
  path(
    'M42 -49 L41 -94 Q40 -102 25 -102 L-98 -104 Q-124 -105 -120 -123 Q-119 -136 -98 -137 L58 -136 Q94 -134 92 -95 L90 -54 Q69 -39 42 -49Z',
    gradient(c, 0, -136, 0, -46, '#ffac90', '#ff4426', '#cc1412', '#790918', '#fe3919'),
  )
  path('M-112 -125 Q-111 -134 -87 -133 L53 -132 Q72 -132 79 -118 Q68 -124 49 -124Z', '#ffd0b5')
  path(
    'M-112 -113 L33 -111 Q56 -111 55 -91 L55 -53 L42 -51 L41 -93 Q42 -102 23 -102 L-98 -104Z',
    '#8b0915',
  )
}

// Cover hybrid (crush/CALDERA recipe): both ghost paths curved on the real
// sheet with stones, brush trail and HUD around them — no diagram panel.
// In-match opening keeps the compact equal-scale lanes above the ice.
export function comparison(c, examples, cover) {
  c.save()
  const navy = '#081a34'
  function box(x, y, w, h, fill) {
    c.fillStyle = fill
    c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill()
  }
  c.textBaseline = 'middle'
  if (cover) {
    examples.forEach(({ g, path, shooter }) => {
      const out = shooter.out
      c.beginPath()
      path.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.lineTo(shooter.x, shooter.y)
      c.setLineDash(out ? [26, 14] : [])
      c.strokeStyle = out ? '#ffb02e' : '#35e0ff'
      c.lineWidth = out ? 7 : 14; c.lineCap = 'round'; c.stroke()
      c.setLineDash([])
      const label = (out ? 'OUT ' : 'STOP ') + g.toFixed(2) + 'g'
      c.font = '900 44px Arial'
      const w = c.measureText(label).width + 36
      const lx = out ? 880 : 430, ly = out ? 248 : 472
      box(lx, ly - 32, w, 64, 'rgba(5,14,34,.88)')
      c.fillStyle = out ? '#ffb02e' : '#7df3ff'
      c.fillText(label, lx + 18, ly + 2)
      if (out) {
        c.beginPath(); c.moveTo(shooter.x - 26, shooter.y - 20); c.lineTo(shooter.x + 14, shooter.y); c.lineTo(shooter.x - 26, shooter.y + 20)
        c.strokeStyle = '#ffb02e'; c.lineWidth = 10; c.stroke()
      } else {
        oval(c, shooter.x, shooter.y, 25, 25, navy)
        oval(c, shooter.x, shooter.y, 14, 14, '#7df3ff')
      }
    })
    c.restore()
    return
  }
  box(25, 103, 939, 74, navy)
  c.fillStyle = '#ffbd51'; c.font = '900 19px Arial'
  c.fillText('SAME THROW', 43, 127)
  c.fillStyle = 'white'; c.fillText('Lower weight as g falls', 43, 153)
  examples.forEach(({ g, path, shooter }, i) => {
    const out = shooter.out
    const y = 140, left = 277 + i * 344, start = left + 152, scale = 0.149
    const project = (x, py) => [start + (x - HACK) * scale, y + (py - Y) * scale]
    const label = (out ? 'OUT ' : 'STOP ') + g.toFixed(2) + 'g'
    c.fillStyle = out ? '#ffbb42' : '#96faff'; c.font = '900 23px Arial'
    c.fillText(label, left, y, 132)
    box(start - 10, y - 27, 190, 54, gradient(c, 0, y - 27, 0, y + 27, '#a5cce6', '#f7fdff', '#a5cce6'))
    for (const [r, color] of [[HOUSE, '#296399'], [104, 'white'], [65, coral], [25, 'white']])
      oval(c, ...project(X, Y), r * scale, r * scale, color)
    c.fillStyle = navy; c.fillRect(project(BACK, Y)[0], y - 27, 1, 54)
    c.beginPath(); c.moveTo(start, y)
    for (const p of path) c.lineTo(...project(...p))
    const [x, endY] = project(shooter.x, shooter.y); c.lineTo(x, endY)
    c.setLineDash(out ? [8, 4] : []); c.strokeStyle = navy; c.lineWidth = 4; c.stroke(); c.setLineDash([])
    oval(c, start, y, 3.5, 3.5, navy)
    if (out) {
      c.beginPath(); c.moveTo(x - 7, endY - 7); c.lineTo(x + 3.5, endY); c.lineTo(x - 7, endY + 7); c.stroke()
    } else { oval(c, x, endY, 7, 7, navy); oval(c, x, endY, 3.9, 3.9, 'white') }
  })
  c.restore()
}
