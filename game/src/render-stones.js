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
export function prediction(c, path) {
  // Repair5: dots show the first 60% of the unswept line only — reading the
  // finish is the player's skill, not a solved stop point.
  path = path.slice(0, Math.max(2, Math.floor(path.length * 0.6)))
  if (path.length > 1) { c.save(); c.strokeStyle = '#ffffffaa'; c.lineWidth = 2; c.beginPath(); path.forEach(([x,y],i)=> i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke(); c.restore() }
  let last = [0, 0]
  for (const p of path) {
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 17) continue
    oval(c, ...p, 5, 5, '#ffffffdb')
    oval(c, ...p, 3.7, 3.7, '#172c4b')
    last = p
  }
  // no stop ring: where it finishes is read, not given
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
  c.drawImage(granite, -7, 455, 420, 270)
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
