import { unlock } from './audio.js'
export function clearSweep(s) {
  s.press = null
  s.keys = new Set()
  s.brushPos = null
  s.brushing = false
  s.sweepInfo = ''
  s.trail = []
}

export function sweepControl(s, r, ratio) {
  const idle = { strength: 0, bias: 0 }
  if (s.hot || r.out || !ratio) return idle
  if (s.ai) return s.frames < s.shot.brushSteps ? { strength: s.shot.strength * Math.min(1, s.frames / Math.max(12, s.shot.brushSteps * 0.6)), bias: 0 } : idle // R3 ramp scaled to capped duration, no instant profile
  if (!s.press && !s.keys.size) return idle
  let quality = 0.72
  let bias = s.press ? 0 : (Number(s.keys.has('d')) - Number(s.keys.has('a'))) * 0.7
  if (s.press?.point) {
    const dx = s.press.point[0] - r.x, dy = s.press.point[1] - r.y
    const zone = ((dx - 48) / 46) ** 2 + (dy / 34) ** 2
    if (zone > 1) return { ...idle, offLane: true }
    quality = 1 - 0.55 * zone
    bias = dy / 34
  }
  const timing = ratio > 0.78 ? 0.55 : ratio > 0.3 ? 1 : 0.88
  return { strength: quality * timing, bias }
}

export function moveBrush(s, e, point) {
  if (s.press?.id !== e.pointerId) return
  if (!(e.buttons & 1)) s.press = null
  else if (s.press.point) s.press.point = point(e)
}

export function bind(s, action) {
  const stage = document.querySelector('main'),
    canvas = document.querySelector('canvas')
  function resize() {
    const scale = Math.min(document.documentElement.clientWidth / 1280, document.documentElement.clientHeight / 720)
    stage.style.transform = 'translate(-50%,-50%) scale(' + scale + ')'
    canvas.width = Math.round(1280 * devicePixelRatio * scale)
    canvas.height = Math.round(720 * devicePixelRatio * scale)
    canvas.getContext('2d').setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)
  function point(e) {
    const r = canvas.getBoundingClientRect()
    return [((e.clientX - r.left) * 1280) / r.width, ((e.clientY - r.top) * 720) / r.height]
  }
  stage.addEventListener('pointermove', (e) => {
    if (s.stack.length || s.cover) return
    if (s.phase === 'slide') return moveBrush(s, e, point)
    if (s.phase === 'aim' && e.buttons & 1 && e.target === canvas) {
      const [x, y] = point(e)
      if (y >= 202 && y <= 526 && x > 160) action('aim', [x, y])
    }
  })
  stage.addEventListener('pointerdown', (e) => {
    unlock()
    if (s.stack.length || s.cover || e.button !== 0) return
    if (s.phase === 'slide' && !s.ai && !s.press) {
      const [x, y] = point(e)
      const button = e.target.closest('[data-key=sweep]')
      if (!button && (e.target !== canvas || x < 36 || x > 1244 || y < 202 || y > 526)) return
      s.frozen = false
      s.press = { id: e.pointerId, point: button ? null : [x, y] }
      stage.setPointerCapture(e.pointerId)
    }
    if (e.target === canvas && s.phase === 'aim') {
      const [x, y] = point(e)
      if (y >= 202 && y <= 526 && x > 160) action('aim', [x, y]) // click/drag aims only; Release or Space throws
    }
  })
  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (b) { action(b.dataset.key); b.blur() }
  })
  stage.addEventListener('input', (e) => action('weight', +e.target.value))
  const release = (e) => {
    if (s.press?.id === e.pointerId) s.press = null
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  stage.addEventListener('lostpointercapture', release)
  window.addEventListener('blur', () => clearSweep(s))
  // Focus loss alone never pauses (it fired repeatedly during AI turns);
  // only a truly hidden tab pauses, and only mid-slide.
  document.addEventListener('visibilitychange', () => {
    clearSweep(s)
    if (document.hidden && !s.cover && !s.stack.length && s.phase === 'slide') { s.pauseReason = 'Paused — tab hidden'; action('pause') }
  })
  window.addEventListener('keyup', (e) => {
    s.keys.delete(e.key.toLowerCase())
  })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    unlock()
    const key = e.key.toLowerCase()
    if (key === 'm') {
      action('mute')
      return
    }
    if (key === 'escape') {
      action(s.stack.length ? 'back' : 'pause')
      return
    }
    if (s.stack.length) {
      if (key === ' ') e.preventDefault() // sweep Space must not activate Next End
      if (key === 'tab' || key.startsWith('arrow')) {
        e.preventDefault()
        const list = [...document.querySelectorAll('#menu button')]
        const d = e.shiftKey || ['arrowup', 'arrowleft'].includes(key) ? -1 : 1
        list[(list.indexOf(document.activeElement) + d + list.length) % list.length].focus()
      }
      return
    }
    if (e.repeat && !key.startsWith('arrow')) return
    if (s.cover) {
      if (key === ' ' || key === 'enter') {
        e.preventDefault()
        action('play')
      }
      return
    }
    if ([' ', 'a', 'd'].includes(key)) {
      e.preventDefault()
      if (key === ' ' && s.phase === 'aim') action('release')
      else if (s.phase === 'slide' && !s.ai) {
        s.frozen = false
        s.keys.add(key)
      }
      return
    }
    if (key.startsWith('arrow')) {
      e.preventDefault()
      const sign = key === 'arrowleft' || key === 'arrowup' ? -1 : 1
      if (key === 'arrowleft' || key === 'arrowright')
        action('weight', s.shot.weight + sign * (e.shiftKey ? 30 : 6))
      else action('angle', sign * (e.shiftKey ? 0.01 : 0.0022)) // felt on the forecast, fine with no Shift
    }
    const command = {
      q: 'out',
      e: 'in',
      1: 'draw',
      2: 'guard',
      3: 'takeout',
      4: 'freeze',
      h: 'help',
      p: 'pause',
    }[key]
    if (command) action(command)
  })
}
