import { unlock } from './audio.js'
export function bind(s, action) {
  const stage = document.querySelector('main'),
    canvas = document.querySelector('canvas')
  function resize() {
    const scale = Math.min(innerWidth / 1280, innerHeight / 720)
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
    const [x, y] = point(e)
    if (s.phase === 'slide') action('pointer', [x, y]) // HUD overlays must not swallow mouse sweep
    else if (s.phase === 'aim' && e.buttons & 1 && y >= 202 && y <= 526 && x > 160) action('aim', [x, y]) // drag to aim; hover never moves the line
  })
  stage.addEventListener('pointerdown', (e) => {
    unlock()
    if (s.stack.length || s.cover || e.button !== 0) return
    if (s.phase === 'slide' && !e.target.closest('[data-key=pause],[data-key=help],[data-key=mute]')) {
      s.frozen = false
      s.hold = true
      // The big SWEEP button holds a centred brush; its own screen position
      // is far from the lane and must not read as off-lane brushing.
      action('pointer', e.target.closest('[data-key=sweep]') ? null : point(e))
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
  const stop = () => { s.hold = false; action('side', 0); action('pointer', null) }
  window.addEventListener('pointerup', stop)
  window.addEventListener('pointercancel', stop)
  // Focus loss alone never pauses (it fired repeatedly during AI turns);
  // only a truly hidden tab pauses, and only mid-slide.
  document.addEventListener('visibilitychange', () => {
    stop()
    if (document.hidden && !s.cover && !s.stack.length && s.phase === 'slide') { s.pauseReason = 'Paused — tab hidden'; action('pause') }
  })
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') stop()
    if (['a', 'd'].includes(e.key.toLowerCase())) action('side', 0)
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
    if ((key === 'a' || key === 'd') && s.phase === 'slide') { action('side', key === 'a' ? -1 : 1); return }
    if (e.repeat && !key.startsWith('arrow')) return
    if (s.cover) {
      if (key === ' ' || key === 'enter') {
        e.preventDefault()
        action('play')
      }
      return
    }
    if (key === ' ') {
      e.preventDefault()
      if (s.phase === 'slide') {
        s.frozen = false
        s.hold = true
      } else action('release')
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
