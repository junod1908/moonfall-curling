import { seeded } from './data-rinks.js'
import { X, Y, HOG, HOUSE, BACK } from './physics.js'
export function oval(c, x, y, w, h, fill) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}
export function gradient(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export function poly(c, points, color) {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function earth(c, x, y, r, rand) {
  const grid = Array.from({ length: 65536 }, rand)
  const n = (x, y) => grid[(x & 255) + 256 * (y & 255)]
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j
    return (
      (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v
    )
  }
  function field(x, y) {
    let f = 0
    for (let a = 0.52; a > 0.01; a *= 0.5, x *= 2.13, y *= 2.13) f += a * noise(x, y)
    return f
  }
  const p = document.createElement('canvas')
  p.width = p.height = 400
  const b = p.getContext('2d'),
    img = b.createImageData(400, 400)
  for (let j = 0; j < 400; j++)
    for (let i = 0; i < 400; i++) {
      const u = i / 200 - 1,
        v = j / 200 - 1,
        z = Math.sqrt(1 - u * u - v * v)
      if (!z) continue
      const a = Math.atan2(u, z) * 3 + 15,
        d = Math.asin(v) * 3 + 12
      const land = field(a, d),
        cloud = field(a * 2, d * 4 + Math.sin(a * 2) + land * 3)
      const light = Math.max(0.035, Math.min(1, (-u * 0.69 - v * 0.52 + z * 0.36) * 1.7))
      const white = Math.max(0, Math.min(1, (cloud - 0.46) * 5))
      const base = land > 0.545 ? [87, 142, 148] : [12, 95, 186]
      for (let k = 0; k < 3; k++)
        img.data[(j * 400 + i) * 4 + k] =
          6 + k * 9 + light * (base[k] * (1 - white) + 240 * white + [185, 215, 250][k] * (1 - z) ** 3)
      img.data[(j * 400 + i) * 4 + 3] = 255
    }
  b.putImageData(img, 0, 0)
  c.save()
  c.shadowColor = '#419aff'
  c.shadowBlur = 34
  oval(c, x, y, r + 1, r + 1, '#a7eeff')
  c.restore()
  c.drawImage(p, x - r, y - r, 2 * r, 2 * r)
}
// Each venue reads differently at a glance: domes, rays, shadow, terraces...
function landmark(c, rand, ice) {
  c.save()
  if (ice.feature === 'ridge') {
    c.strokeStyle = '#e8f2ff55'; c.lineWidth = 7
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(180 + i * 60, 176); c.lineTo(60 + i * 170, 60 + rand() * 40); c.stroke() }
  } else if (ice.feature === 'shadow') {
    c.fillStyle = '#01040d99'; c.fillRect(0, 0, 520, 190)
    c.fillStyle = '#bfe9ff'; c.font = '800 15px Arial'; c.fillText('POLAR SHADOW', 28, 42)
  } else if (ice.feature === 'crater' || ice.feature === 'shelf') {
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.ellipse(240 + i * 26, 168 - i * 13, 210 - i * 34, 26 - i * 4, 0, Math.PI, Math.PI * 2)
      c.strokeStyle = i % 2 ? '#9db8d4aa' : '#31455f'; c.lineWidth = 9; c.stroke()
    }
  } else if (ice.feature === 'storm') {
    c.strokeStyle = '#7fb6e866'; c.lineWidth = 10
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(300 + i * 190, 86, 44 + i * 9, 0.4, 4.4); c.stroke() }
  } else if (ice.feature === 'glow') {
    const g = gradient(c, 0, 120, 0, 190, '#7dffd400', '#7dffd466')
    c.fillStyle = g; c.fillRect(0, 110, 1280, 80)
    oval(c, 330, 150, 150, 20, '#a8ffe955')
  } else if (ice.feature === 'plain') {
    c.fillStyle = '#0d1626aa'
    for (let i = 0; i < 9; i++) oval(c, 90 + i * 140 + rand() * 40, 166, 52, 9, '#0d1626aa')
  } else if (ice.feature === 'bay') {
    c.strokeStyle = '#9fe8ff66'; c.lineWidth = 8
    c.beginPath(); c.arc(330, 210, 190, Math.PI * 1.05, Math.PI * 1.95); c.stroke()
    c.strokeStyle = '#ff9d5c55'
    c.beginPath(); c.arc(330, 210, 150, Math.PI * 1.1, Math.PI * 1.9); c.stroke()
  } else if (ice.feature === 'valley') {
    c.fillStyle = '#0a1626bb'
    poly(c, [[40, 190], [420, 96], [760, 190]], '#0a1626bb')
    poly(c, [[520, 190], [880, 110], [1220, 190]], '#0a162688')
    c.strokeStyle = '#cfe8ff55'; c.lineWidth = 5
    c.beginPath(); c.moveTo(420, 96); c.lineTo(760, 190); c.moveTo(880, 110); c.lineTo(1220, 190); c.stroke()
  } else if (ice.feature === 'lake') {
    oval(c, 360, 150, 300, 26, '#7fc4e855')
    oval(c, 360, 146, 240, 16, '#cfeeff66')
    c.fillStyle = '#eaf7ff'; c.font = '800 15px Arial'; c.fillText('LACUS SOMNIORUM', 250, 118)
  } else if (ice.feature === 'peak') {
    poly(c, [[120, 190], [330, 42], [540, 190]], '#22344f')
    poly(c, [[282, 84], [330, 42], [378, 84], [348, 74], [330, 92], [312, 74]], '#e8f4ff')
    c.fillStyle = '#ffd090'; c.fillRect(326, 38, 3, 14)
  }
  c.restore()
}
function landscape(c, rand, ice) {
  c.fillStyle = gradient(c, 0, 0, 0, 207, '#03091a', '#0a1b38', '#45729a')
  c.fillRect(0, 0, 1280, 720)
  for (let i = 0; i < 650; i++) {
    const x = rand() * 1280,
      y = rand() * 180,
      r = rand() ** 6 * 1.3 + 0.23
    oval(c, x, y, r, r, '#d7f1ff')
    if (r > 1.43) {
      c.fillStyle = '#defaff99'
      c.fillRect(x - 5, y - 0.45, 10, 0.9)
      c.fillRect(x - 0.45, y - 5, 0.9, 10)
    }
  }
  const earthR = { shadow: 58, glow: 96, storm: 70 }[ice.feature] || 81
  earth(c, ice.feature === 'shadow' ? 1120 : 1075, 99, earthR, rand)
  landmark(c, rand, ice)
  for (let layer = 0; layer < 3; layer++) {
    const base = 157 + layer * 16
    for (let x = -80; x < 1380; x += 38 + rand() * 48) {
      const top = base - 12 - rand() * (x > 880 ? 46 : 24)
      const color = ['#435979', '#2a3c57', '#172236'][layer]
      poly(
        c,
        [
          [x - 112, base + 27],
          [x - 34, top + 16],
          [x, top],
          [x + 110, base + 27],
        ],
        color,
      )
      for (let i = 0; i < 48; i++) {
        const u = x + rand() * 60 - 41,
          t = top + Math.abs(u - x) * 0.49 + rand() * 9
        poly(
          c,
          [
            [u, t],
            [u - 17 - rand() * 47, base + 20],
            [u - 12, base + 20],
          ],
          u > x ? '#050f1c44' : '#b5cdeb29',
        )
      }
    }
  }
  c.fillStyle = gradient(c, 0, 174, 0, 720, '#172437', '#43516a', '#0b1425')
  c.fillRect(0, 174, 1280, 546)
  for (let i = 0; i < 8500; i++) {
    const x = rand() * 1280,
      y = 175 + rand() * 545
    if (y > 200 && y < 530 && x > 35 && x < 1245) continue
    const w = rand() ** 6 * 13 + 0.7
    oval(c, x, y, w, w * 0.3, '#00081766')
    poly(
      c,
      [
        [x - w, y],
        [x - w * 0.4, y - w * 0.45],
        [x + w * 0.6, y],
      ],
      '#8ea3bd55',
    )
  }
  // Survey masts and habitat
  for (const x of [873, 894, 1210]) {
    c.fillStyle = '#091326'
    c.fillRect(x, 114, 4, 64)
    c.fillRect(x - 6, 128, 16, 3)
    c.fillRect(x - 4, 134, 12, 2)
    oval(c, x + 2, 114, 2, 2, '#ff8255')
  }
  for (const x of [925, 970, 1170]) {
    oval(c, x, 173, 26, 18, gradient(c, x - 26, 0, x + 24, 0, '#dcf4ff', '#657888', '#121d34'))
    c.fillStyle = '#111a2e'
    c.fillRect(x - 31, 166, 63, 13)
    for (let j = -24; j < 24; j += 9) {
      c.fillStyle = '#ffd090'
      c.fillRect(x + j, 169, 5, 3)
    }
  }
}
let cache, key
export function sheet(c, ice) {
  const id = ice.name + c.canvas.width
  if (key !== id) {
    cache = document.createElement('canvas')
    cache.width = c.canvas.width
    cache.height = c.canvas.height
    const b = cache.getContext('2d')
    b.scale(cache.width / 1280, cache.height / 720)
    paint(b, ice)
    key = id
  }
  c.drawImage(cache, 0, 0, 1280, 720)
}
function paint(c, ice) {
  const rand = seeded(1027)
  landscape(c, rand, ice)
  c.fillStyle = '#060e1e'
  c.fillRect(15, 181, 1250, 376)
  c.fillStyle = '#54687b'
  c.fillRect(20, 188, 1240, 352)
  for (const y of [185, 526]) {
    c.fillStyle = gradient(c, 0, y, 0, y + 17, '#a4b8c9', '#3b536a', '#172738', '#060b14')
    c.fillRect(19, y, 1242, 17)
    for (let x = 36; x < 1244; x += 86) {
      c.fillStyle = '#0f1723'
      c.fillRect(x, y, 3, 17)
      c.fillStyle = x % 172 === 36 ? '#b5f4ff' : '#ffc15e'
      c.fillRect(x + 13, y + 6, 57, 4)
    }
  }
  c.save()
  c.beginPath()
  c.rect(36, 202, 1208, 324)
  c.clip()
  c.fillStyle = gradient(c, 0, 202, 0, 526, '#89afcd', ice.tint, '#effaff', ice.tint, '#94b9d4')
  c.fillRect(36, 202, 1208, 324)
  c.fillStyle = '#4a8ca721'
  c.fillRect(HOG, 202, X - HOG, 324)
  for (const [r, col] of [
    [HOUSE + 2, '#edfaff'],
    [HOUSE, '#316491'],
    [104, '#f9fcff'],
    [65, '#f54e36'],
    [25, '#fffefa'],
  ])
    oval(c, X, Y, r, r, col)
  for (const x of [256, HOG]) {
    c.fillStyle = '#c94135'
    c.fillRect(x - 4, 202, 8, 324)
    for (const y of [226, 502])
      poly(
        c,
        [
          [x + 10, y - 9],
          [x + 20, y],
          [x + 10, y + 9],
        ],
        '#b33c31',
      )
  }
  c.fillStyle = '#1a425496'
  c.fillRect(36, Y - 1, 1208, 2)
  for (const x of [119, X, BACK]) c.fillRect(x - 1, 202, 2, 324)
  for (let x = 314; x < 664; x += 42) {
    c.fillRect(x, 202, 2, 12)
    c.fillRect(x, 514, 2, 12)
  }
  for (const y of [Y - 46, Y + 15]) {
    c.fillStyle = '#293d54'
    c.fillRect(83, y, 23, 31)
    c.fillStyle = '#738da2'
    c.fillRect(87, y + 3, 6, 25)
  }
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 1280,
      y = 202 + rand() * 324
    c.fillStyle = i % 2 ? '#ffffff35' : '#26477110'
    c.fillRect(x, y, rand() * 105, 0.75)
  }
  for (let i = 0; i < 41000; i++) {
    c.fillStyle = i % 2 ? '#ffffff64' : '#11325819'
    c.fillRect(rand() * 1280, 202 + rand() * 324, 1.3, 1.3)
  }
  for (let i = 0; i < 520; i++) {
    const x = rand() * 1280,
      y = 202 + rand() * 324
    poly(
      c,
      [
        [x, y],
        [x + rand() * 125, y + rand() * 76 - 38],
        [x + 2, y + 1],
      ],
      '#ffffff53',
    )
  }
  c.restore()
}
